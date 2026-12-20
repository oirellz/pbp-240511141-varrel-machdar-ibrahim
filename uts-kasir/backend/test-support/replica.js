const { spawn, spawnSync } = require('node:child_process');
const { once } = require('node:events');
const { mkdtemp, rm } = require('node:fs/promises');
const net = require('node:net');
const path = require('node:path');
const { randomUUID } = require('node:crypto');
const { setTimeout: delay } = require('node:timers/promises');
const { MongoClient } = require('mongoose').mongo;

const binary = process.env.MONGOD_BINARY || 'mongod';
const binaryProbe = spawnSync(binary, ['--version'], { encoding: 'utf8', timeout: 5000 });
const skipReplica = binaryProbe.error?.code === 'ENOENT' && !process.env.MONGOD_BINARY ? 'mongod tidak tersedia' : false;
async function startReplica(t) {
  if (binaryProbe.status !== 0) throw Error(`mongod tidak tersedia: ${binaryProbe.error || binaryProbe.stderr}`);
  const portProbe = net.createServer();
  portProbe.listen(0, '127.0.0.1');
  await once(portProbe, 'listening');
  const { port } = portProbe.address();
  await new Promise(resolve => portProbe.close(resolve));
  const dbpath = await mkdtemp(path.resolve(__dirname, '..', '.mongo-test-'));
  const name = `test_${randomUUID().replaceAll('-', '')}`;
  const host = `127.0.0.1:${port}`;
  const child = spawn(binary, ['--dbpath', dbpath, '--bind_ip', '127.0.0.1', '--port', String(port), '--replSet', name, '--oplogSize', '64'], { stdio: ['ignore', 'pipe', 'pipe'] });
  const closed = once(child, 'close');
  let log = '';
  const collect = chunk => { log = (log + chunk).slice(-64000); };
  child.stdout.on('data', collect);
  child.stderr.on('data', collect);
  const client = new MongoClient(`mongodb://${host}/?directConnection=true`, { serverSelectionTimeoutMS: 5000 });
  t.after(async () => {
    await client.close();
    if (child.exitCode === null && child.signalCode === null) child.kill();
    await closed;
    await rm(dbpath, { recursive: true, force: true, maxRetries: 5 });
  });
  const deadline = Date.now() + 30000;
  while (!log.includes('Waiting for connections')) {
    if (child.exitCode !== null || Date.now() >= deadline) throw Error(`mongod gagal dimulai: ${log.slice(-2000)}`);
    await delay(100);
  }
  const admin = client.db('admin');
  const options = await admin.command({ getCmdLineOpts: 1 });
  if (options.parsed.storage.dbPath !== dbpath || (options.parsed.replication.replSet || options.parsed.replication.replSetName) !== name) throw Error('Instance mongod bukan fixture pengujian.');
  await admin.command({ replSetInitiate: { _id: name, members: [{ _id: 0, host }] } });
  while (!(await admin.command({ hello: 1 })).isWritablePrimary) {
    if (Date.now() >= deadline) throw Error('Replica gagal memilih primary.');
    await delay(100);
  }
  return `mongodb://${host}/kasir_test?replicaSet=${name}`;
}
module.exports = { startReplica, skipReplica };
