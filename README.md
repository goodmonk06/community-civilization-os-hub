# Community Civilization OS Hub

**The Cerebral Cortex of an AI-Powered Community Operating System**

The Community Civilization OS Hub is a centralized control tower and orchestration platform for distributed community management systems. It acts as the "brain" that coordinates, configures, and monitors a constellation of specialized modules, each handling different aspects of community operations.

## 🎯 Vision

This repository embodies a **registry-based architecture** where the hub itself doesn't re-implement all functionality. Instead, it:

- **Registers** external modules (services/repos) that provide specialized capabilities
- **Configures** which modules are enabled for each community (multi-tenant)
- **Orchestrates** data flow and integration between modules
- **Monitors** health and metrics across the entire ecosystem
- **Provides** a unified dashboard for operators to manage communities

Think of it as the conductor of an orchestra, where each module is a virtuoso musician playing their part in harmony.

## 🏗️ Architecture

```
┌─────────────────────────────────────────────────────────────┐
│           COMMUNITY CIVILIZATION OS HUB                     │
│                 (This Repository)                           │
│                                                             │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐     │
│  │   Module     │  │  Community   │  │   Health     │     │
│  │   Registry   │  │   Config     │  │   Monitor    │     │
│  └──────────────┘  └──────────────┘  └──────────────┘     │
│                                                             │
│  ┌──────────────────────────────────────────────────────┐  │
│  │         Unified API Layer (REST)                     │  │
│  └──────────────────────────────────────────────────────┘  │
│                                                             │
│  ┌──────────────────────────────────────────────────────┐  │
│  │          Operator Dashboard (Next.js)                │  │
│  └──────────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────┘
                           │
        ┌──────────────────┼──────────────────┐
        │                  │                  │
        ▼                  ▼                  ▼
┌──────────────┐  ┌──────────────┐  ┌──────────────┐
│ Gamification │  │ Notification │  │   Knowledge  │
│    Engine    │  │     Hub      │  │     Graph    │
└──────────────┘  └──────────────┘  └──────────────┘

        │                  │                  │
        ▼                  ▼                  ▼
┌──────────────┐  ┌──────────────┐  ┌──────────────┐
│ Soul Profile │  │   Retreat    │  │  AI Mentor   │
│   Registry   │  │   Planner    │  │   Network    │
└──────────────┘  └──────────────┘  └──────────────┘
```

### Core Components

1. **Module Registry**
   - Central catalog of available external modules
   - Metadata: name, description, category, docs URL
   - Integration contracts (stub implementations for now)

2. **Community Management**
   - Multi-tenant architecture
   - Each community can enable/disable different modules
   - Per-community configuration storage

3. **Health Monitoring**
   - Periodic health checks across all enabled modules
   - Aggregated metrics and historical snapshots
   - Real-time status dashboard

4. **Unified API**
   - RESTful endpoints for all operations
   - Consistent response format
   - Error handling and validation

5. **Operator Dashboard**
   - Web-based UI for managing communities
   - Module toggle controls
   - Health visualization
   - Configuration management

## 📊 Data Model

### Core Entities

#### Community
Represents a distinct tenant/organization in the civilization OS.

```typescript
{
  id: string
  slug: string (unique)
  name: string
  description: string
  createdAt: DateTime
  updatedAt: DateTime
}
```

#### ModuleDefinition
Catalog of available external modules that can be integrated.

```typescript
{
  id: string
  key: string (unique, e.g., "gamification-loyalty-engine")
  name: string
  description: string
  category: string (e.g., "engagement", "knowledge")
  docsUrl: string
  createdAt: DateTime
  updatedAt: DateTime
}
```

#### CommunityModule
Junction table linking communities to their enabled modules.

```typescript
{
  id: string
  communityId: string
  moduleDefinitionId: string
  status: "enabled" | "disabled"
  configJson: JSON (flexible per-module config)
  createdAt: DateTime
  updatedAt: DateTime
}
```

#### HealthSnapshot
Point-in-time health metrics for communities.

```typescript
{
  id: string
  communityId: string
  takenAt: DateTime
  source: "stub" | "external"
  metricsJson: JSON (flexible metrics storage)
}
```

## 🚀 Getting Started

### Prerequisites

- **Node.js**: v18 or higher
- **pnpm**: v8 or higher
- **PostgreSQL**: v14 or higher (or use Docker)
- **Docker** (optional, for containerized setup)

### Local Development Setup

1. **Clone the repository**

```bash
git clone https://github.com/yourusername/community-civilization-os-hub.git
cd community-civilization-os-hub
```

2. **Install dependencies**

```bash
pnpm install
```

3. **Set up environment variables**

```bash
cp .env.example .env
```

Edit `.env` and configure your database connection:

```env
DATABASE_URL="postgresql://postgres:postgres@localhost:5432/civilization_os_hub?schema=public"
APP_BASE_URL="http://localhost:3000"
```

4. **Run database migrations**

```bash
pnpm db:migrate
```

5. **Seed the database with sample data**

```bash
pnpm db:seed
```

This will create:
- 3 sample communities (Inner Circle Alpha, Spiritual Empire Beta, Cosmic Collective)
- 6 module definitions
- Community-module associations
- Sample health snapshots

6. **Start the development server**

```bash
pnpm dev
```

7. **Open the dashboard**

Navigate to [http://localhost:3000/dashboard](http://localhost:3000/dashboard)

### Docker Setup

For a fully containerized environment:

```bash
# Build and start all services
pnpm docker:up

# Or manually with docker-compose
docker-compose up -d
```

This will:
- Start PostgreSQL on port 5432
- Build and start the Next.js app on port 3000
- Run migrations and seed data automatically

To stop:

```bash
pnpm docker:down
```

## 🧪 Testing

Run the test suite:

```bash
# Run all tests
pnpm test

# Run in watch mode
pnpm test:watch
```

Current test coverage includes:
- Module client registry functionality
- Health metric aggregation
- Module toggling logic
- Error handling and resilience

## 📡 API Reference

### Communities

#### List all communities
```http
GET /api/communities
```

**Response:**
```json
{
  "success": true,
  "data": [
    {
      "id": "...",
      "slug": "inner-circle-alpha",
      "name": "Inner Circle Alpha",
      "description": "...",
      "modules": [...],
      "enabledModulesCount": 5
    }
  ]
}
```

#### Create a new community
```http
POST /api/communities
Content-Type: application/json

{
  "slug": "new-community",
  "name": "New Community",
  "description": "Optional description"
}
```

#### Get a specific community
```http
GET /api/communities/{slug}
```

### Modules

#### List modules for a community
```http
GET /api/communities/{slug}/modules
```

#### Toggle module status
```http
POST /api/communities/{slug}/modules/{moduleKey}/toggle
```

**Example:**
```bash
curl -X POST http://localhost:3000/api/communities/inner-circle-alpha/modules/gamification-loyalty-engine/toggle
```

### Health Monitoring

#### Get aggregated health metrics
```http
GET /api/communities/{slug}/health
```

**Response:**
```json
{
  "success": true,
  "data": {
    "communityId": "...",
    "communitySlug": "inner-circle-alpha",
    "overallHealthScore": 94.5,
    "moduleHealths": [
      {
        "moduleKey": "gamification-loyalty-engine",
        "moduleName": "Gamification & Loyalty Engine",
        "status": "healthy",
        "responseTime": 150,
        "totalPoints": 45000,
        "activeQuests": 23
      }
    ],
    "timestamp": "2025-11-18T12:00:00Z"
  }
}
```

#### Save health snapshot
```http
GET /api/communities/{slug}/health?save=true
```

## 🎮 Example Workflows

### Enable a Module for a Community

1. Navigate to the dashboard: `/dashboard`
2. Click on a community (e.g., "Inner Circle Alpha")
3. Find the module card (e.g., "Gamification & Loyalty Engine")
4. Click "Enable" or "Disable" to toggle

**Programmatically:**
```bash
curl -X POST http://localhost:3000/api/communities/inner-circle-alpha/modules/gamification-loyalty-engine/toggle
```

### Fetch Health Metrics via API

```bash
curl http://localhost:3000/api/communities/inner-circle-alpha/health
```

This will:
1. Query all enabled modules for the community
2. Fetch health metrics from each module client (stub)
3. Aggregate results with an overall health score
4. Return the combined metrics

### Monitor Historical Health

1. Navigate to a community detail page
2. View the "Health History" chart
3. Observe trends over time

Health snapshots are automatically created when you fetch health with `?save=true`.

## 🔌 Module Integration

### Registered Modules

Currently registered modules (stub implementations):

1. **Gamification & Loyalty Engine** (`gamification-loyalty-engine`)
   - Category: engagement
   - Capabilities: points-management, quest-system, leaderboards, achievement-badges

2. **Unified Notification Hub** (`unified-notification-hub`)
   - Category: communication
   - Capabilities: email, SMS, push, in-app notifications, templates, scheduling

3. **Organization Knowledge Graph Hub** (`org-knowledge-graph-hub`)
   - Category: knowledge
   - Capabilities: entity-management, relationship-mapping, semantic-search

4. **Member Soul Profile Registry** (`member-soul-profile-registry`)
   - Category: member-experience
   - Capabilities: profile-creation, values-assessment, growth-metrics

5. **Retreat Planner Engine** (`retreat-planner-engine`)
   - Category: operations
   - Capabilities: end-to-end retreat planning and logistics

6. **AI Mentor Network** (`ai-mentor-network`)
   - Category: member-experience
   - Capabilities: personalized AI coaching and mentorship

### Adding New Modules

To add a new module:

1. **Register the module definition** in the seed script or via Prisma Studio

2. **Create a module client** in `src/lib/modules/`

3. **Register the client** in `src/lib/modules/index.ts`

See the full documentation in the source code for detailed examples.

## 🔮 Future Extensions

### Planned Features

- **Real HTTP Integration**: Replace stub clients with actual HTTP calls to external services
- **WebSocket Support**: Real-time health updates and event streaming
- **Advanced Configuration**: Visual config editor for module settings
- **Authentication**: Integration with universal-auth-idp
- **Authorization**: Role-based access control for operators
- **Event Sourcing**: Outbox pattern for inter-module communication
- **GraphQL API**: Alternative to REST for more flexible querying
- **Module Marketplace**: Discover and install community-built modules
- **Analytics Dashboard**: Deeper insights and trends across communities
- **Alerting System**: Notifications when modules go down or health degrades

## 🛠️ Development

### Project Structure

```
community-civilization-os-hub/
├── prisma/
│   ├── schema.prisma          # Database schema
│   └── seed.ts                # Seed script
├── src/
│   ├── app/
│   │   ├── api/               # REST API routes
│   │   ├── dashboard/         # Dashboard pages
│   │   └── ...
│   ├── components/            # React components
│   ├── lib/
│   │   ├── db.ts              # Prisma client
│   │   └── modules/           # Module clients
│   └── __tests__/             # Jest tests
├── docker-compose.yml
├── Dockerfile
└── package.json
```

### Database Management

```bash
# Create a new migration
pnpm db:migrate

# Reset the database (WARNING: destructive)
pnpm db:reset

# Open Prisma Studio (GUI)
pnpm db:studio
```

## 📝 Scripts Reference

| Script | Description |
|--------|-------------|
| `pnpm dev` | Start development server |
| `pnpm build` | Build for production |
| `pnpm start` | Start production server |
| `pnpm lint` | Run ESLint |
| `pnpm test` | Run Jest tests |
| `pnpm db:migrate` | Run Prisma migrations |
| `pnpm db:seed` | Seed the database |
| `pnpm docker:up` | Start Docker containers |
| `pnpm setup` | Full setup (install, generate, migrate, seed) |

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

---

Built with ❤️ for the next generation of conscious communities.
