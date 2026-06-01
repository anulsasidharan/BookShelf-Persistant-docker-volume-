# 📚 BookShelf — Docker Volume Persistence Demo

A complete demonstration of Docker data persistence using **named volumes** with PostgreSQL.  
Built with: **Node.js + Express + PostgreSQL + Docker Compose**

---

## 🎯 What This Demonstrates

| Concept | How It's Shown |
|---|---|
| ❌ Data loss without volumes | `docker-compose-no-volume.yml` — data gone on `down` |
| ✅ Data persistence with volumes | `docker-compose.yml` — data survives container deletion |
| Volume creation | `docker volume create` |
| Volume inspection | `docker volume inspect` |
| Container lifecycle | `up → add data → down → up` cycle |
| Data recovery | Books re-appear after container recreation |

---

## 🏗️ Architecture

### Service Topology — With Persistent Volume (`docker-compose.yml`)

```mermaid
graph TD
    Browser["🌐 Browser<br/>localhost:3000"]
    PGAdmin["🛠️ pgAdmin<br/>localhost:5050"]

    subgraph bookshelf_net ["🔗 Docker Bridge Network — bookshelf_net"]
        App["📦 bookshelf_app<br/>Node.js · Express<br/>:3000"]
        PG["🐘 bookshelf_postgres<br/>PostgreSQL 15-alpine<br/>:5432"]
        PGA["🖥️ bookshelf_pgadmin<br/>pgAdmin 4<br/>:80"]
    end

    subgraph host ["🖥️ Host Machine"]
        Volume[("💾 Named Volume<br/>bookshelf_postgres_data<br/>/var/lib/docker/volumes/…/_data")]
        InitSQL["📄 init.sql<br/>(bind mount — seed data)"]
    end

    Browser -->|"HTTP :3000"| App
    PGAdmin -->|"HTTP :5050 → :80"| PGA
    App -->|"TCP :5432<br/>pg hostname: postgres"| PG
    PGA -->|"TCP :5432"| PG
    PG <-->|"mount /var/lib/postgresql/data"| Volume
    InitSQL -->|"bind mount<br/>/docker-entrypoint-initdb.d/"| PG

    style bookshelf_net fill:#1a1a2e,stroke:#4fc3f7,color:#e0e0e0
    style host fill:#0d2b0d,stroke:#66bb6a,color:#e0e0e0
    style Volume fill:#1b5e20,stroke:#a5d6a7,color:#ffffff
    style App fill:#0d47a1,stroke:#90caf9,color:#ffffff
    style PG fill:#4a148c,stroke:#ce93d8,color:#ffffff
    style PGA fill:#b71c1c,stroke:#ef9a9a,color:#ffffff
    style Browser fill:#37474f,stroke:#90a4ae,color:#ffffff
    style PGAdmin fill:#37474f,stroke:#90a4ae,color:#ffffff
    style InitSQL fill:#3e2723,stroke:#a1887f,color:#ffffff
```

---

### Docker Network Diagram — With vs Without Volume

```mermaid
graph LR
    subgraph withVol ["✅ docker-compose.yml  —  Data Persists"]
        direction TB
        A_app["📦 bookshelf_app<br/>host port 3000"]
        A_pg["🐘 bookshelf_postgres<br/>no host port exposed"]
        A_pga["🛠️ bookshelf_pgadmin<br/>host port 5050"]
        A_net(["bookshelf_net<br/>bridge"])
        A_vol[("💾 bookshelf_postgres_data<br/>named volume")]

        A_app --- A_net
        A_pg  --- A_net
        A_pga --- A_net
        A_pg  <-.->|persists| A_vol
    end

    subgraph noVol ["❌ docker-compose-no-volume.yml  —  Data Lost on Down"]
        direction TB
        B_app["📦 bookshelf_app_novol<br/>host port 3000"]
        B_pg["🐘 bookshelf_postgres_novol<br/>no host port exposed"]
        B_net(["bookshelf_net_novol<br/>bridge"])
        B_layer["⚠️ Container Writable Layer<br/>(ephemeral — deleted with container)"]

        B_app --- B_net
        B_pg  --- B_net
        B_pg  -.-|stored in| B_layer
    end

    style withVol fill:#0a2a0a,stroke:#66bb6a,color:#e0e0e0
    style noVol fill:#2a0a0a,stroke:#ef5350,color:#e0e0e0
    style A_vol fill:#1b5e20,stroke:#a5d6a7,color:#ffffff
    style B_layer fill:#b71c1c,stroke:#ef9a9a,color:#ffffff
    style A_net fill:#1a237e,stroke:#7986cb,color:#ffffff
    style B_net fill:#4a148c,stroke:#ce93d8,color:#ffffff
```

---

### Volume Lifecycle — Data Persistence Flow

```mermaid
sequenceDiagram
    participant User
    participant Docker
    participant Container as bookshelf_postgres (container)
    participant Volume as bookshelf_postgres_data (volume)

    Note over User,Volume: ✅ WITH Named Volume (docker-compose.yml)

    User->>Docker: docker compose up -d
    Docker->>Volume: Create volume (if not exists)
    Docker->>Container: Start container
    Container->>Volume: Mount at /var/lib/postgresql/data
    User->>Container: Add books via UI
    Container->>Volume: Write data to volume

    User->>Docker: docker compose down
    Docker->>Container: Stop & remove container
    Note over Volume: 💾 Volume & data remain untouched

    User->>Docker: docker compose up -d
    Docker->>Container: Recreate container
    Container->>Volume: Re-mount same volume
    Note over Container: ✅ All books still present!

    Note over User,Volume: ❌ WITHOUT Volume (docker-compose-no-volume.yml)

    User->>Docker: docker compose -f docker-compose-no-volume.yml up -d
    Docker->>Container: Start container (writable layer only)
    User->>Container: Add books via UI
    Container-->Container: Write data to container layer

    User->>Docker: docker compose -f docker-compose-no-volume.yml down
    Docker->>Container: Stop & remove container + its writable layer
    Note over Container: ❌ All data is permanently gone!
```

---

## 📁 Project Structure

```
docker-volumes-demo/
├── docker-compose.yml              ← WITH persistent volume ✅
├── docker-compose-no-volume.yml    ← WITHOUT volume (data loss demo) ❌
├── init.sql                        ← DB schema + seed data
├── app/
│   ├── Dockerfile
│   ├── server.js                   ← Express API (books CRUD)
│   ├── package.json
│   └── public/
│       └── index.html              ← Demo UI with live status
└── README.md
```

---

## 🚀 Quick Start

```bash
git clone https://github.com/anulsasidharan/docker-volumes-demo.git
cd docker-volumes-demo
docker compose up -d
```

Open → **http://localhost:3000**

---

## 📹 Demo Walkthrough

### PART 1 — Without Volumes (Data Loss)

```bash
# Start WITHOUT a volume
docker compose -f docker-compose-no-volume.yml up -d
```

1. Open http://localhost:3000 — notice the red badge: **"Running WITHOUT Volume"**
2. Add 3–4 books using the form
3. Verify they appear in the list

```bash
# DELETE the containers
docker compose -f docker-compose-no-volume.yml down
```

```bash
# Restart fresh
docker compose -f docker-compose-no-volume.yml up -d
```

4. Open http://localhost:3000 — **all books are gone** ❌  
   This is because data was stored only in the container's writable layer.

```bash
# Clean up
docker compose -f docker-compose-no-volume.yml down
```

---

### PART 2 — Volume Creation & Inspection

```bash
# See all volumes currently on the system
docker volume ls

# Create the volume manually (compose also creates it automatically)
docker volume create bookshelf_postgres_data

# Inspect the volume — see where Docker stores it on disk
docker volume inspect bookshelf_postgres_data
```

**Expected output:**
```json
[
    {
        "CreatedAt": "2024-01-15T10:30:00Z",
        "Driver": "local",
        "Labels": {},
        "Mountpoint": "/var/lib/docker/volumes/bookshelf_postgres_data/_data",
        "Name": "bookshelf_postgres_data",
        "Options": {},
        "Scope": "local"
    }
]
```

The `Mountpoint` shows where Docker physically stores the data on your host machine.

---

### PART 3 — With Volumes (Data Persists)

```bash
# Start WITH persistent volume
docker compose up -d
```

1. Open http://localhost:3000 — notice green badge: **"Running WITH Persistent Volume"**
2. Add 4–5 books (include memorable titles for the demo)
3. Note the book count shown in "Live Status"

```bash
# Verify data is in PostgreSQL
docker exec -it bookshelf_postgres psql -U admin -d booksdb -c "SELECT * FROM books;"

# Now DELETE all containers
docker compose down
```

4. Confirm containers are gone:
```bash
docker ps -a  # bookshelf containers should not appear
```

```bash
# BUT the volume still exists!
docker volume ls
# NAME                       DRIVER    SCOPE
# bookshelf_postgres_data    local     local
```

```bash
# Recreate containers from scratch
docker compose up -d
```

5. Open http://localhost:3000 — **all books are still there** ✅  
   Data persisted because PostgreSQL's data directory was stored in the named volume.

---

### PART 4 — Volume Commands Reference

```bash
# List all volumes
docker volume ls

# Inspect a specific volume
docker volume inspect bookshelf_postgres_data

# See which containers are using the volume
docker ps --filter volume=bookshelf_postgres_data

# Backup volume data
docker run --rm \
  -v bookshelf_postgres_data:/data \
  -v $(pwd):/backup \
  alpine tar czf /backup/volume-backup.tar.gz /data

# Remove the volume (data permanently deleted)
docker volume rm bookshelf_postgres_data

# Remove all unused volumes
docker volume prune
```

---

## 🔍 How the Volume Works

In `docker-compose.yml`:

```yaml
services:
  postgres:
    image: postgres:15-alpine
    volumes:
      - postgres_data:/var/lib/postgresql/data   # ← Mount point inside container

volumes:
  postgres_data:                   # ← Named volume declaration
    name: bookshelf_postgres_data
    driver: local
```

**What happens:**
- PostgreSQL stores all its data in `/var/lib/postgresql/data` inside the container
- Docker mounts the named volume `bookshelf_postgres_data` to that path
- The named volume lives at `/var/lib/docker/volumes/bookshelf_postgres_data/` on the host
- When the container is deleted, the volume and its data remain untouched
- When a new container mounts the same volume, it sees all the previous data

---

## 🧹 Cleanup

```bash
# Stop and remove containers + network (volume survives)
docker compose down

# Stop and remove EVERYTHING including the volume (data deleted)
docker compose down --volumes

# Remove the volume manually
docker volume rm bookshelf_postgres_data
```

---

## 🛠️ API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/books` | Get all books |
| POST | `/api/books` | Add a book `{ title, author, genre }` |
| DELETE | `/api/books/:id` | Delete a book |
| GET | `/api/status` | App + DB status + volume mode |

---

## 📊 Volume vs No-Volume Summary

| | Without Volume | With Volume |
|---|---|---|
| **Data stored in** | Container writable layer | Named volume on host |
| **`docker compose down`** | ❌ Data lost | ✅ Data preserved |
| **Container recreation** | ❌ Starts empty | ✅ Data restored |
| **Use case** | Dev/test only | Production databases |

---

*Part of the OrionVexa Docker series — [orionvexa.ca](https://orionvexa.ca)*
