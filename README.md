# Node.js Deploy with GitHub Actions

A small Express server, containerised with Docker and deployed automatically to an AWS EC2 instance (Ubuntu) over SSH whenever code is pushed to `main`.

## How it works

```
git push (main) → GitHub Actions → SSH into EC2 → git pull → docker compose up -d --build
```

## Tech stack

- Node.js 22 (Alpine image)
- Express 5
- Docker and Docker Compose
- AWS EC2 (Ubuntu)
- GitHub Actions with [`appleboy/ssh-action`](https://github.com/appleboy/ssh-action)

## Project structure

```
.
├── .github/workflows/deploy.yaml   # CI/CD workflow
├── screenshots/                    # Proof of deployment
├── Dockerfile                      # Container image
├── docker-compose.yaml             # Service definition
├── index.js                        # Express server
├── LICENSE
├── package.json
└── package-lock.json
```

## Run locally

Requires Node.js 18 or newer.

```bash
git clone https://github.com/SushantDhungel/Node-js-deploy-github-action.git
cd Node-js-deploy-github-action
npm install
npm start
```

Open <http://localhost:8080>. You should see:

```
Hello From the server side
```

To use a different port: `PORT=3000 npm start`.

## Run with Docker

```bash
docker compose up -d --build   # build and start
docker compose logs -f         # view logs
docker compose down            # stop
```

The app is published on port `8080`. To change it, edit the `ports` mapping in `docker-compose.yaml`.

## Deployment setup

### 1. Prepare the EC2 instance

Launch an EC2 instance with an Ubuntu AMI. Its default user is `ubuntu`, which matches the path used in the workflow.

Add these inbound rules to its security group:

| Port | Purpose | Source      |
|------|---------|-------------|
| 22   | SSH     | `0.0.0.0/0` |
| 8080 | App     | `0.0.0.0/0` |

Port 22 is open to any address because GitHub-hosted runners do not use a single fixed IP. Keep password login disabled so that only SSH keys work.

An EC2 public IP changes when the instance is stopped and started. Attach an Elastic IP to keep the address fixed.

Connect to the instance:

```bash
ssh -i your-key.pem ubuntu@<ec2-public-ip>
```

Then, on the instance:

1. Install Git, [Docker Engine and the Compose plugin](https://docs.docker.com/engine/install/ubuntu/).
2. Allow your user to run Docker without `sudo`, then log out and back in:

   ```bash
   sudo usermod -aG docker $USER
   ```

3. Clone the repository to the path the workflow uses:

   ```bash
   cd /home/ubuntu
   git clone https://github.com/SushantDhungel/Node-js-deploy-github-action.git
   ```

### 2. Create an SSH key

Run this on the EC2 instance. The key has no passphrase because the workflow does not supply one.

```bash
ssh-keygen -t ed25519 -f ~/.ssh/github_actions -C "github-actions" -N ""
cat ~/.ssh/github_actions.pub >> ~/.ssh/authorized_keys
cat ~/.ssh/github_actions   # copy this into the SSH_KEY secret
```

### 3. Add repository secrets

Go to **Settings → Secrets and variables → Actions → New repository secret**.

| Secret     | Value                                                        |
|------------|--------------------------------------------------------------|
| `SSH_HOST` | EC2 public IP, Elastic IP or domain                          |
| `SSH_NAME` | SSH username (for example `ubuntu`)                          |
| `SSH_KEY`  | Full private key, including the `BEGIN` and `END` lines      |

### 4. Deploy

```bash
git push origin main
```

Follow the run in the repository's **Actions** tab, then visit `http://<ec2-public-ip>:8080`.

## Screenshots

Proof of the deployment on AWS EC2.

> **Note:** The EC2 instance shown here will be deleted after this demonstration. The IP address in the screenshots is not a live link to this project.

### EC2 instance running

![EC2 instance running](screenshots/01-ec2-instance.png)

### Security group inbound rules

![Security group inbound rules](screenshots/02-security-group.png)

### GitHub Actions secrets (names only)

![GitHub Actions secrets (names only)](screenshots/03-github-secrets.png)

### Workflow run history

![Workflow run history](screenshots/04-actions-runs.png)

### Successful run: job setup

![Successful run: job setup](screenshots/05-deploy-job-setup.png)

### Successful run: git pull over SSH

![Successful run: git pull over SSH](screenshots/06-deploy-git-pull.png)

### Successful run: Docker build

![Successful run: Docker build](screenshots/07-deploy-docker-build.png)

### Successful run: container started

![Successful run: container started](screenshots/08-deploy-success.png)

### Container running on EC2

![Container running on EC2](screenshots/09-docker-ps.png)

### Live application

![Live application](screenshots/10-live-app.png)

## Troubleshooting

| Symptom | What to check |
|---|---|
| Run fails with no jobs ("invalid workflow file") | YAML indentation: `steps:` must be nested inside the `deploy:` job |
| `unable to authenticate` | `SSH_NAME` and `SSH_KEY` are correct, and the public key is in `authorized_keys` |
| `i/o timeout` | `SSH_HOST` is correct and the security group allows port 22 |
| Deploys stopped working after an instance restart | The public IP changed; update `SSH_HOST` |
| `No such file or directory` | The repository is cloned at `/home/ubuntu/Node-js-deploy-github-action` |
| `permission denied` on the Docker socket | The SSH user is in the `docker` group |
| `docker: 'compose' is not a docker command` | Install the Docker Compose plugin |
| Run is green but the app is unchanged | Check the log for a failed `git pull` (for example, local edits on the server) |

## License

This project is licensed under the MIT License. See [LICENSE](LICENSE).