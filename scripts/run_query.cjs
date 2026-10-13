const fs = require('fs');
const https = require('https');

const token = fs.readFileSync('.supabase-token', 'utf8').trim();
const file = process.argv[2] || 'database/migracion_17_split_70_30.sql';
const sql = fs.readFileSync(file, 'utf8');
const projectRef = 'pwgofasontumxgzahuph';

const req = https.request({
  hostname: 'api.supabase.com',
  path: `/v1/projects/${projectRef}/database/query`,
  method: 'POST',
  headers: {
    'Authorization': `Bearer ${token}`,
    'Content-Type': 'application/json'
  }
}, (res) => {
  let data = '';
  res.on('data', chunk => data += chunk);
  res.on('end', () => console.log('Status:', res.statusCode, 'Body:', data));
});
req.on('error', err => console.error('Error:', err.message));
req.write(JSON.stringify({ query: sql }));
req.end();
