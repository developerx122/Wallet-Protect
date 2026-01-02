# Contributing to Wallet Protect 🛡️

Thank you for your interest in contributing!

## Development Setup

```bash
git clone https://github.com/YOUR_USERNAME/wallet-protect.git
cd wallet-protect
pnpm install
cp .env.example .env
pnpm prisma:generate
pnpm prisma:migrate:dev
pnpm dev
```

## Pull Request Process

1. Create a feature branch: `git checkout -b feature/your-feature`
2. Make changes and test: `pnpm test && pnpm lint`
3. Commit using conventional commits: `feat:`, `fix:`, `docs:`, etc.
4. Push and create PR

## Commit Convention

| Type | Description |
|------|-------------|
| `feat` | New feature |
| `fix` | Bug fix |
| `docs` | Documentation |
| `refactor` | Code restructuring |
| `test` | Adding tests |
| `chore` | Maintenance |

## Code Standards

- TypeScript strict mode
- Prettier formatting
- ESLint rules
- Test coverage for new features
