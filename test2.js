import puppeteer from 'puppeteer';

(async () => {
  const browser = await puppeteer.launch({ args: ['--no-sandbox', '--disable-setuid-sandbox'] });
  const page = await browser.newPage();
  
  page.on('response', response => {
    if (response.headers()['content-type']?.includes('application/json') && response.url().includes('tsx')) {
      console.log('JSON RESPONSE FOR TSX:', response.url());
    }
    if (response.headers()['content-type']?.includes('application/json') && response.request().resourceType() === 'script') {
       console.log('SCRIPT AS JSON:', response.url());
    }
  });

  await page.goto('http://localhost:3000', { waitUntil: 'networkidle0' });
  await browser.close();
})();
