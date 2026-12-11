import { after, before, beforeEach, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import { MongoMemoryServer } from 'mongodb-memory-server';
import createApp from '../src/app.js';
import { connectDatabase, disconnectDatabase } from '../src/config/db.js';
import Service from '../src/models/Service.js';
import Incident from '../src/models/Incident.js';

let mongod;
let app;

describe('CloudPulse API Integration Tests', () => {
  before(async () => {
    process.env.NODE_ENV = 'test';
    mongod = await MongoMemoryServer.create();
    await connectDatabase(mongod.getUri());
    app = createApp();
  });

  beforeEach(async () => {
    await Incident.deleteMany({});
    await Service.deleteMany({});
  });

  after(async () => {
    await disconnectDatabase();
    if (mongod) {
      await mongod.stop();
    }
  });

  it('GET /api/health returns healthy status when connected to MongoDB', async () => {
    const res = await request(app).get('/api/health');
    assert.equal(res.status, 200);
    assert.equal(res.body.success, true);
    assert.equal(res.body.data.database, 'connected');
  });

  it('validates service creation and rejects invalid URLs and duplicate names', async () => {
    const invalidRes = await request(app).post('/api/services').send({
      name: 'Edge Gateway',
      category: 'API',
      region: 'us-east-1',
      endpointUrl: 'not-a-valid-url',
    });
    assert.equal(invalidRes.status, 400);
    assert.equal(invalidRes.body.success, false);

    const validRes = await request(app).post('/api/services').send({
      name: 'Edge Gateway',
      category: 'API',
      region: 'us-east-1',
      endpointUrl: 'https://api.example.com/health',
      uptimePercentage: 99.95,
      latencyMs: 30,
    });
    assert.equal(validRes.status, 201);
    assert.equal(validRes.body.data.name, 'Edge Gateway');

    const dupRes = await request(app).post('/api/services').send({
      name: 'edge gateway',
      category: 'API',
      region: 'us-east-1',
      endpointUrl: 'https://api.example.com/health',
    });
    assert.equal(dupRes.status, 409);
  });

  it('handles full incident lifecycle and syncs affected service status', async () => {
    const serviceRes = await request(app).post('/api/services').send({
      name: 'Managed Redis',
      category: 'Database',
      region: 'eu-west-1',
      endpointUrl: 'https://redis.example.com/ping',
    });
    assert.equal(serviceRes.status, 201);
    const serviceId = serviceRes.body.data._id;

    // Open critical incident -> service should become major_outage
    const incRes = await request(app).post('/api/incidents').send({
      title: 'Redis primary node unreachable',
      description: 'Health checks failing across eu-west-1a availability zone.',
      severity: 'critical',
      affectedServices: [serviceId],
      author: 'Sanchit',
    });
    assert.equal(incRes.status, 201);
    const incidentId = incRes.body.data._id;
    assert.equal(incRes.body.data.updates.length, 1);

    const degradedSvc = await Service.findById(serviceId);
    assert.equal(degradedSvc.status, 'major_outage');

    // Deleting sole service on active incident should be blocked (409)
    const blockedDelete = await request(app).delete(`/api/services/${serviceId}`);
    assert.equal(blockedDelete.status, 409);

    // Post resolved update -> incident gets resolvedAt and service returns to operational
    const updateRes = await request(app)
      .post(`/api/incidents/${incidentId}/updates`)
      .send({
        status: 'resolved',
        message: 'Failover completed and cluster stabilized.',
        author: 'Sanchit',
      });
    assert.equal(updateRes.status, 200);
    assert.equal(updateRes.body.data.status, 'resolved');
    assert.ok(updateRes.body.data.resolvedAt);
    assert.equal(updateRes.body.data.updates.length, 2);

    const recoveredSvc = await Service.findById(serviceId);
    assert.equal(recoveredSvc.status, 'operational');

    // Summary endpoint reflects updated KPIs
    const summaryRes = await request(app).get('/api/dashboard/summary');
    assert.equal(summaryRes.status, 200);
    assert.equal(summaryRes.body.data.overallStatus, 'operational');
    assert.equal(summaryRes.body.data.resolvedIncidentsCount, 1);
    assert.equal(summaryRes.body.data.activeIncidentsCount, 0);
  });

  it('reconciles service status from the highest-severity active incidents', async () => {
    const firstServiceRes = await request(app).post('/api/services').send({
      name: 'Incident Sync API',
      category: 'API',
      region: 'us-east-1',
      endpointUrl: 'https://api.example.com/health',
    });
    const secondServiceRes = await request(app).post('/api/services').send({
      name: 'Incident Sync Worker',
      category: 'Compute',
      region: 'us-west-2',
      endpointUrl: 'https://worker.example.com/health',
    });
    const firstServiceId = firstServiceRes.body.data._id;
    const secondServiceId = secondServiceRes.body.data._id;

    const lowIncidentRes = await request(app).post('/api/incidents').send({
      title: 'Minor API latency',
      description: 'A small number of requests are slower than expected.',
      severity: 'low',
      affectedServices: [firstServiceId],
      syncServiceStatus: false,
    });
    assert.equal(lowIncidentRes.status, 201);
    assert.equal((await Service.findById(firstServiceId)).status, 'degraded');
    const lowIncidentId = lowIncidentRes.body.data._id;

    const criticalIncidentRes = await request(app).post('/api/incidents').send({
      title: 'API outage',
      description: 'Requests to the service are failing.',
      severity: 'critical',
      affectedServices: [firstServiceId],
    });
    assert.equal(criticalIncidentRes.status, 201);
    assert.equal((await Service.findById(firstServiceId)).status, 'major_outage');
    const criticalIncidentId = criticalIncidentRes.body.data._id;

    const editCriticalRes = await request(app)
      .put(`/api/incidents/${criticalIncidentId}`)
      .send({ severity: 'high' });
    assert.equal(editCriticalRes.status, 200);
    assert.equal((await Service.findById(firstServiceId)).status, 'partial_outage');

    const moveIncidentRes = await request(app)
      .put(`/api/incidents/${criticalIncidentId}`)
      .send({ affectedServices: [secondServiceId] });
    assert.equal(moveIncidentRes.status, 200);
    assert.equal((await Service.findById(firstServiceId)).status, 'degraded');
    assert.equal((await Service.findById(secondServiceId)).status, 'partial_outage');

    const anotherCriticalRes = await request(app).post('/api/incidents').send({
      title: 'Critical API regression',
      description: 'A new failure affects API requests.',
      severity: 'critical',
      affectedServices: [firstServiceId],
    });
    assert.equal(anotherCriticalRes.status, 201);
    assert.equal((await Service.findById(firstServiceId)).status, 'major_outage');

    const deleteCriticalRes = await request(app).delete(
      `/api/incidents/${anotherCriticalRes.body.data._id}`
    );
    assert.equal(deleteCriticalRes.status, 200);
    assert.equal((await Service.findById(firstServiceId)).status, 'degraded');

    const resolveLowRes = await request(app)
      .post(`/api/incidents/${lowIncidentId}/updates`)
      .send({
        status: 'resolved',
        message: 'Latency returned to normal.',
        syncServiceStatus: false,
      });
    assert.equal(resolveLowRes.status, 200);
    assert.equal((await Service.findById(firstServiceId)).status, 'operational');

    const resolveMovedIncidentRes = await request(app)
      .post(`/api/incidents/${criticalIncidentId}/updates`)
      .send({
        status: 'resolved',
        message: 'Worker service recovered.',
      });
    assert.equal(resolveMovedIncidentRes.status, 200);
    assert.equal((await Service.findById(secondServiceId)).status, 'operational');

    const deleteResolvedRes = await request(app).delete(
      `/api/incidents/${criticalIncidentId}`
    );
    assert.equal(deleteResolvedRes.status, 200);
    assert.equal((await Service.findById(secondServiceId)).status, 'operational');
  });

  it('returns 400 for malformed ObjectId and 404 for nonexistent service', async () => {
    const badIdRes = await request(app).get('/api/services/not-an-object-id');
    assert.equal(badIdRes.status, 400);

    const missingRes = await request(app).get('/api/services/507f1f77bcf86cd799439011');
    assert.equal(missingRes.status, 404);
  });
});
