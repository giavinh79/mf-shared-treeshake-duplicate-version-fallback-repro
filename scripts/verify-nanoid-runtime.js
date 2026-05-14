const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright');

const root = path.resolve(__dirname, '..');
const remoteDist = path.join(root, 'dist');
const hostDist = path.join(root, 'dist-host');

const contentTypes = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.map': 'application/json; charset=utf-8',
};

const serveDirectory = (directory, port) =>
  new Promise(resolve => {
    const server = http.createServer((request, response) => {
      const requestPath = request.url === '/' ? '/index.html' : request.url;
      const filePath = path.join(directory, decodeURIComponent(requestPath));

      if (!filePath.startsWith(directory) || !fs.existsSync(filePath)) {
        response.writeHead(404);
        response.end('Not found');
        return;
      }

      response.writeHead(200, {
        'Access-Control-Allow-Origin': '*',
        'Content-Type':
          contentTypes[path.extname(filePath)] || 'application/octet-stream',
      });
      fs.createReadStream(filePath).pipe(response);
    });

    server.listen(port, '127.0.0.1', () => resolve(server));
  });

const closeServer = server =>
  new Promise((resolve, reject) => {
    server.close(error => {
      if (error) {
        reject(error);
        return;
      }

      resolve();
    });
  });

const run = async () => {
  const remoteServer = await serveDirectory(remoteDist, 51873);
  const hostServer = await serveDirectory(hostDist, 51874);
  const browser = await chromium.launch();
  const page = await browser.newPage();
  const messages = [];

  page.on('console', message => {
    messages.push(message.text());
  });
  page.on('pageerror', error => {
    messages.push(error.stack || error.message);
  });

  try {
    await page.goto('http://127.0.0.1:51874', { waitUntil: 'networkidle' });
    await page.waitForTimeout(500);

    const bodyText = await page.locator('body').innerText();
    const output = [bodyText, ...messages].join('\n');

    if (!/Host lazy component uses root nanoid@5/.test(output)) {
      throw new Error(
        ['Expected host lazy React component to use root nanoid@5.', output].join(
          '\n\n',
        ),
      );
    }

    if (
      !/No fallback item found for shareKey: nanoid and version: 3\.3\.11/.test(
        output,
      )
    ) {
      throw new Error(
        ['Expected nanoid v3 fallback lookup to fail.', output].join('\n\n'),
      );
    }

    console.log('Verified nanoid runtime failure:');
    console.log(bodyText);
  } finally {
    await browser.close();
    await closeServer(hostServer);
    await closeServer(remoteServer);
  }
};

run().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
