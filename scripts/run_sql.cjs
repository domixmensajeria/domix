const fs = require('fs');
const https = require('https');

const token = fs.readFileSync('.supabase-token', 'utf8').trim();
const query = process.argv[2];

if (!query) {
  console.error('Please pass a SQL query as argument');
  process.exit(1);
}

const req = https.request({
  hostname: 'api.supabase.com',
  path: '/v1/projects/pwgofasontumxgzahuph/database/query',
  method: 'POST',
  headers: {
    'Authorization': `Bearer ${token}`,
    'Content-Type': 'application/json'
  }
}, (res) => {
  let data = '';
  res.on('data', chunk => data += chunk);
  res.on('end', () => console.log('Result:', data));
});
req.on('error', err => console.error('Error:', err.message));
req.write(JSON.stringify({ query }));
req.end();
