import env from '../config/env.js';
import { connectDatabase, disconnectDatabase } from '../config/db.js';
import Service from '../models/Service.js';
import Incident from '../models/Incident.js';

const SAMPLE_SERVICES = [
  {
    name: 'Edge API Gateway',
    category: 'API',
    region: 'us-east-1',
    endpointUrl: 'https://api.cloudpulse.dev/v1/health',
    status: 'operational',
    uptimePercentage: 99.98,
    latencyMs: 34,
    description: 'Primary ingress proxy handling TLS termination, routing, and rate limiting.',
  },
  {
    name: 'Compute Node Fleet',
    category: 'Compute',
    region: 'us-west-2',
    endpointUrl: 'https://compute.cloudpulse.dev/status',
    status: 'degraded',
    uptimePercentage: 99.42,
    latencyMs: 185,
    description: 'Containerized worker nodes running autoscaled customer workloads.',
  },
  {
    name: 'Managed Object Storage',
    category: 'Storage',
    region: 'eu-central-1',
    endpointUrl: 'https://storage.cloudpulse.dev/ping',
    status: 'operational',
    uptimePercentage: 99.99,
    latencyMs: 52,
    description: 'Multi-AZ S3-compatible blob store with automated lifecycle replication.',
  },
  {
    name: 'Primary PostgreSQL Cluster',
    category: 'Database',
    region: 'us-east-1',
    endpointUrl: 'https://db-east.cloudpulse.dev/health',
    status: 'operational',
    uptimePercentage: 99.97,
    latencyMs: 28,
    description: 'High-availability relational cluster with synchronous standby failover.',
  },
  {
    name: 'IAM & SSO Identity Service',
    category: 'Authentication',
    region: 'global',
    endpointUrl: 'https://auth.cloudpulse.dev/jwks',
    status: 'partial_outage',
    uptimePercentage: 98.85,
    latencyMs: 410,
    description: 'OAuth2 / OIDC token issuer and RBAC policy enforcement engine.',
  },
  {
    name: 'Global Anycast DNS & CDN',
    category: 'Networking',
    region: 'global',
    endpointUrl: 'https://cdn.cloudpulse.dev/healthz',
    status: 'maintenance',
    uptimePercentage: 99.95,
    latencyMs: 19,
    description: 'Edge caching PoPs and health-checked DNS failover routing.',
  },
];

async function seed() {
  await connectDatabase(env.mongodbUri);

  await Incident.deleteMany({});
  await Service.deleteMany({});

  const createdServices = await Service.insertMany(SAMPLE_SERVICES);
  const byName = Object.fromEntries(createdServices.map((s) => [s.name, s._id]));

  const now = Date.now();
  const minsAgo = (m) => new Date(now - m * 60 * 1000);

  const sampleIncidents = [
    {
      title: 'Elevated token issuance latency in IAM & SSO',
      description:
        'Customers in ap-south-1 and eu-west-1 are experiencing intermittent 504 timeouts during OAuth2 token refresh.',
      severity: 'high',
      status: 'identified',
      affectedServices: [byName['IAM & SSO Identity Service']],
      createdAt: minsAgo(48),
      updates: [
        {
          status: 'investigating',
          message: 'Automated monitors flagged p99 latency > 400ms on auth token endpoint.',
          author: 'A. Sharma (SRE)',
          createdAt: minsAgo(48),
        },
        {
          status: 'identified',
          message:
            'Root cause isolated to connection pool saturation on session cache replica. Scaling read replicas now.',
          author: 'S. Bhatia (On-Call)',
          createdAt: minsAgo(20),
        },
      ],
    },
    {
      title: 'Compute autoscaler lag in us-west-2',
      description:
        'New VM and container provisioning requests are queued for 2–4 minutes above normal baseline.',
      severity: 'medium',
      status: 'monitoring',
      affectedServices: [byName['Compute Node Fleet']],
      createdAt: minsAgo(95),
      updates: [
        {
          status: 'investigating',
          message: 'Provisioning queue depth exceeded threshold in us-west-2a.',
          author: 'S. Bhatia (On-Call)',
          createdAt: minsAgo(95),
        },
        {
          status: 'monitoring',
          message: 'Scheduler workers restarted and backlog is draining steadily.',
          author: 'S. Bhatia (On-Call)',
          createdAt: minsAgo(35),
        },
      ],
    },
    {
      title: 'Brief connection spike on Edge API Gateway',
      description:
        'Burst traffic triggered short-lived 429/502 responses for ~12 minutes before edge capacity auto-adjusted.',
      severity: 'low',
      status: 'resolved',
      affectedServices: [byName['Edge API Gateway'], byName['Primary PostgreSQL Cluster']],
      createdAt: minsAgo(360),
      resolvedAt: minsAgo(325),
      updates: [
        {
          status: 'investigating',
          message: 'Investigating elevated 5xx ratio on us-east-1 ingress nodes.',
          author: 'R. Verma (SRE)',
          createdAt: minsAgo(360),
        },
        {
          status: 'identified',
          message: 'Identified uncached webhook retry storm from a misconfigured client.',
          author: 'R. Verma (SRE)',
          createdAt: minsAgo(345),
        },
        {
          status: 'resolved',
          message: 'Adaptive rate-limiting rule deployed; error rates returned to < 0.01%.',
          author: 'R. Verma (SRE)',
          createdAt: minsAgo(325),
        },
      ],
    },
  ];

  await Incident.insertMany(sampleIncidents);

  console.log(
    `[Seed] Inserted ${createdServices.length} services and ${sampleIncidents.length} incidents.`
  );
  await disconnectDatabase();
}

seed().catch(async (err) => {
  console.error('[Seed Error]', err);
  await disconnectDatabase();
  process.exit(1);
});
