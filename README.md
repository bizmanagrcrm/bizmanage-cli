# Bizmanage CLI

A command-line interface tool for building customizations for the Bizmanage SaaS platform locally. The CLI helps developers sync code between their local filesystem and the Bizmanage platform API.

## Features

- 🔐 **Authentication Management** - Login/logout with support for multiple environment aliases
- ⬇️ **Pull Customizations** - Download customizations from the platform to local files
- ⬆️ **Push Customizations** - Upload local customizations with validation and testing
- 📋 **Metadata Validation** - Strict schema validation using Zod
- 🧪 **Testing Integration** - Automatic test execution before deployment
- 📁 **Organized Structure** - Clean file organization with metadata files
- 🔄 **Smart Caching** - Hash-based change detection for efficient syncing with cache management

## Installation

### From npm
```bash
npm install -g bizmanage-cli
```

### Using npx (no installation required)
```bash
npx bizmanage-cli --help
npx bizmanage-cli login
```

### Local Development
```bash
git clone https://github.com/yourusername/bizmanage-cli.git
cd bizmanage-cli
npm install
npm run build
npm link
```

## Quick Start

1. **Login to your Bizmanage instance:**
   ```bash
   bizmanage login
   ```

2. **Pull existing customizations:**
   ```bash
   bizmanage pull
   ```

3. **Make changes to your code in the `./src` directory**

   `src/` is your source of truth. Pull writes platform customizations into your local codebase, you review and edit those files in git, and push deploys the contents of that codebase back to Bizmanage.

4. **Push changes back to the platform:**
   ```bash
   bizmanage push
   ```

## Commands

### `bizmanage login`

Save your API key and test authentication with the Bizmanage platform.

```bash
bizmanage login [options]
```

**How it works:**
1. Prompts for your Instance URL and API Key
2. Tests authentication using `GET /restapi/ping`
3. Saves API key securely only if authentication succeeds

**Options:**
- `-a, --alias <alias>` - Configuration alias (default: "default")

**Example:**
```bash
# Login with default alias
bizmanage login

# Login with custom alias for different environments
bizmanage login --alias production
bizmanage login --alias development
```

### `bizmanage logout`

Delete saved API key and authentication configuration.

```bash
bizmanage logout [options]
```

**How it works:**
1. Removes the saved API key from secure storage
2. Deletes all associated configuration data

**Options:**
- `-a, --alias <alias>` - Configuration alias to remove (default: "default")
- `--all` - Remove all saved API keys and configurations

**Examples:**
```bash
# Logout from default configuration
bizmanage logout

# Logout from specific alias
bizmanage logout --alias production

# Remove all saved API keys
bizmanage logout --all
```

### `bizmanage init`

Initialize a new Bizmanage project structure with all necessary directories and configuration files.

```bash
bizmanage init [project-name] [options]
```

**Arguments:**
- `[project-name]` - Optional project name. If not provided, you'll be prompted to enter one.

**Options:**
- `-a, --alias <alias>` - Configuration alias to use (default: "default")
- `--force` - Overwrite existing project files

**How it works:**
1. Prompts for project name (if not provided) and description
2. Creates project directory structure (`src/objects`, `src/backend`, `src/reports`, `src/pages`)
3. Generates `bizmanage.config.json` with project metadata
4. Creates `.gitignore` that keeps `src/` tracked and ignores only local Bizmanage cache/runtime files
5. Sets up `.bizmanage` directory for cache and internal files

**Created Structure:**
```
project-name/
├── src/
│   ├── objects/
│   ├── backend/
│   ├── reports/
│   └── pages/
├── .bizmanage/          # Cache and internal files (auto-created)
├── bizmanage.config.json # Project configuration
└── .gitignore           # Pre-configured ignore rules
```

**Examples:**
```bash
# Interactive setup (prompts for name)
bizmanage init

# Initialize with project name
bizmanage init my-project

# Initialize in current directory
bizmanage init . --force

# Initialize with specific environment alias
bizmanage init my-project --alias production
```

### `bizmanage create-view`

Create a new local view scaffold inside an existing Bizmanage project.

```bash
bizmanage create-view <name> [options]
```

**Arguments:**
- `<name>` - Internal view name

**Options:**
- `-p, --path <path>` - Project path (default: current directory)
- `--display-name <name>` - Display name shown in Bizmanage
- `--force` - Overwrite an existing scaffold for the same view

**What it creates:**
1. `src/objects/<view-name>/definition.json`
2. Empty `fields/`, `actions/`, and `data/` directories
3. A minimal valid definition boilerplate with `internal_name` and `display_name`

**Examples:**
```bash
# Create a new scaffold in the current project
bizmanage create-view customer-status

# Create a scaffold with a custom display name
bizmanage create-view customer_status --display-name "Customer Status"

# Create the scaffold in another project directory
bizmanage create-view approvals --path /path/to/project
```

### `bizmanage status`

Show current login status and saved API keys.

```bash
bizmanage status [options]
```

**Options:**
- `-p, --path <path>` - Project path (default: current directory)
- `--auth-only` - Show only authentication status
- `--changes-only` - Show only file changes

**Shows:**
- All saved configuration aliases
- Instance URLs for each alias
- Masked API keys (for security)
- File change statistics (changed, new, deleted files)
- Changes grouped by type (objects, backend scripts, reports, pages)

**Examples:**
```bash
# Full status (auth + changes)
bizmanage status

# Show only authentication info
bizmanage status --auth-only

# Show only file changes
bizmanage status --changes-only

# Check status in different project
bizmanage status -p /path/to/project
```

### `bizmanage status-detail`

Show detailed authentication, connection, and project status with comprehensive information.

```bash
bizmanage status-detail [options]
```

**Options:**
- `-a, --alias <alias>` - Configuration alias to check (default: "default")
- `--project` - Show detailed project status if in a project directory
- `--api` - Test API endpoints and show available data

**Shows:**
- Detailed configuration information
- API connection test results
- Project metadata (name, description, created date)
- Last pull/push timestamps
- Local item counts by type
- Available API endpoints (with --api flag)

**Examples:**
```bash
# Basic detailed status
bizmanage status-detail

# Check specific alias
bizmanage status-detail --alias production

# Include project information
bizmanage status-detail --project

# Test API endpoints
bizmanage status-detail --api

# Full detailed report
bizmanage status-detail --project --api
```

### `bizmanage clear-cache`

Clear the hash cache, making all files behave as if they are new. This is useful when you want to force a complete re-sync of all files on the next pull or push operation.

```bash
bizmanage clear-cache [options]
```

**Aliases:**
- `bizmanage rm-cache`
- `bizmanage cache-clear`

**Options:**
- `-p, --path <path>` - Project path (default: current directory)

**How it works:**
1. Removes all file hashes from the cache (`.bizmanage/file-hashes.json`)
2. Shows statistics about how many files were cleared
3. Next pull/push will treat all files as new/changed

**When to use:**
- Force a complete re-sync of all files
- After manually modifying files outside the CLI
- Troubleshooting sync issues
- Reset after resolving merge conflicts

**Examples:**
```bash
# Clear cache in current directory
bizmanage clear-cache

# Clear cache in specific project
bizmanage clear-cache -p /path/to/project

# Using aliases
bizmanage rm-cache
bizmanage cache-clear
```

### `bizmanage validate`

Validate project files or a specific file for schema compliance and best practices. By default, only validates changed files for faster validation during development.

```bash
bizmanage validate [options]
```

**Options:**
- `-f, --file <path>` - Validate a specific file instead of entire project
- `-p, --path <path>` - Project path (default: current directory)
- `-a, --all` - Validate all files (default: only changed files)

**Features:**
- **Smart validation** - By default, only validates changed/new files for faster feedback
- **Auto-detection** - Automatically detects customization type from file path
- **Schema validation** - Validates against Zod schemas for each customization type
- **Business logic checks** - Additional validation rules beyond basic schema
- **JavaScript syntax** - Checks for syntax errors in .js files (supports top-level await)
- **SQL validation** - Basic SQL query validation for reports
- **HTML validation** - Tag balance checking for pages
- **Extensible** - Easy to add new validation rules per customization type

**Customization Types Detected:**
- `object` - Object definitions (definition.json)
- `action` - Actions (.js and .json files)
- `field` - Field definitions
- `data` - Table data seed files (.json object or array files under `src/objects/<table>/data/`)
- `backend-script` - Backend scripts (.js and .json)
- `report` - Reports (.sql and .json)
- `page` - Pages (.html and .json)

**Examples:**
```bash
# Validate only changed files (fast, recommended for development)
bizmanage validate

# Validate all files in the project (full check)
bizmanage validate --all

# Validate a specific file
bizmanage validate -f src/backend/my-script.js

# Validate a specific metadata file
bizmanage validate -f src/objects/custom-table/definition.json

# Validate project in a different directory
bizmanage validate -p /path/to/project
```

**Output:**
- ✅ Success with warnings count (if any)
- ❌ Errors grouped by customization type
- ⚠️ Warnings grouped by customization type
- Validation errors include file path and specific issue location

### `bizmanage test`

Test authentication and connection to the Bizmanage API.

```bash
bizmanage test [options]
```

**Options:**
- `-a, --alias <alias>` - Test specific alias configuration (default: "default")
- `--ping-only` - Only run the ping test without detailed report
- `--verbose` - Show verbose output

**Examples:**
```bash
# Test default configuration
bizmanage test

# Test specific alias
bizmanage test --alias production

# Quick ping test only
bizmanage test --ping-only

# Verbose output with configuration details
bizmanage test --verbose
```

**API Endpoint Tested:**
- `GET /restapi/ping` - Returns 200 if authenticated, 403 if not authenticated

### `bizmanage pull`

Download customizations from the platform to your local filesystem.

```bash
bizmanage pull [options]
```

**Options:**
- `-a, --alias <alias>` - Configuration alias to use (default: "default")
- `-o, --output <path>` - Output directory (default: "./src")
- `-d, --delay <ms>` - Delay in milliseconds between API requests (default: 0)
- `--init` - Initialize a new project structure
- `-f, --force` - Force pull even when local changes exist (overwrites local files)
- `--include <target>` - Pull only selected targets: objects, fields, actions, reports, pages, scripts
- `--object <name>` - Limit object-scoped pulls to matching tables/views
- `--view <name>` - Alias for `--object`
- `--field <name>` - Pull only matching fields; supports `table.field` or `table:field`
- `--action <name>` - Pull only matching actions; supports `table.action` or `table:action`
- `--report <name>` - Pull only matching reports
- `--page <name>` - Pull only matching pages
- `--script <name>` - Pull only matching backend scripts

Targets and selectors can be repeated or passed as comma-separated values.

When pulling fields and actions, objects/views with no returned fields or actions are skipped so the CLI does not create empty object folders for them, but action-only tables still get written.

**Example:**
```bash
# Pull to default ./src directory (fast, no delay)
bizmanage pull

# Pull to custom directory
bizmanage pull --output ./my-customizations

# Pull using specific environment
bizmanage pull --alias production

# Pull with rate limiting (safe for large projects or rate-limited APIs)
bizmanage pull --delay 100

# Pull with slower rate limiting for heavily rate-limited instances
bizmanage pull --delay 500

# Pull and overwrite local changes (use only after committing/pushing your work)
bizmanage pull -f

# Pull only pages
bizmanage pull --include pages

# Pull actions for a specific object/view
bizmanage pull --include actions --object customers

# Pull a specific field
bizmanage pull --field customers.status

# Pull specific reports and pages
bizmanage pull --report sales-summary --page /dashboards/team-overview
```

> Pull safety: If local changes are detected, the pull is blocked to avoid overwriting your work. Commit and push your changes first, or rerun with `-f` to forcefully overwrite local files (the CLI clears its hash cache in force mode so every pulled file is rewritten).

### `bizmanage delete`

Move a page, backend script, report, or custom action on one instance to its Recycle Bin.
Use the exact page URL slug, script name, report internal name, or `table:action` identifier.
Explicitly select a login alias.

```bash
bizmanage delete page operations-dashboard --alias staging --dry-run
bizmanage delete script nightly_sync --alias staging
bizmanage delete report monthly_revenue --alias staging --dry-run
bizmanage delete action custom.projects:send_reminder__c --alias staging
```

`--dry-run` looks up the live target and shows the impact. For an actual
deletion, type the full word `yes` (case-insensitive) and press Enter in an interactive terminal. Page deletion affects every
version at that URL. Script deletion deactivates the script and stops its
scheduled jobs. Only genuine custom actions are eligible, and deleting an action group detaches its children.
Report and action deletion require a core version with the corresponding soft-delete endpoints.
An API administrator can soft-delete reports and scripts created by other users
on core versions that support this permission. The CLI shows a warning before confirmation.

`bizmanage delete` affects only the selected instance. Local files and the
GitHub repository stay intact. Removing a file from Git also leaves the
deployed customization in place.

- **Retiring a customization from the project:** Remove its files in a regular
  Git commit or pull request. Remove both the `.json` and `.sql` for a report.
  For a custom action, remove its `.json` and its `.js` if it has one.
  The files remain recoverable from Git history.
- **Deleting from one instance only:** Keep the files if another instance still
  needs them. Exclude the customization when pushing to the instance where you
  deleted it. A later push can recreate it after it is permanently removed
  from the Recycle Bin.

### `bizmanage push`

Push local customizations to Bizmanage platform with validation and testing. By default, only pushes changed files for faster deployment.

```bash
bizmanage push [options]
```

**Options:**
- `-a, --alias <alias>` - Configuration alias to use (default: "default")
- `-s, --source <path>` - Source directory (default: current directory)
- `--all` - Push all files (default: only changed files)
- `--skip-tests` - Skip running tests before deploy
- `--skip-validation` - Skip metadata validation
- `--include <target>` - Push only selected targets: objects, fields, actions, reports, pages, scripts, data
- `--object <name>` - Limit object-scoped pushes to matching tables/views
- `--view <name>` - Alias for `--object`
- `--field <name>` - Push only matching fields; supports `table.field` or `table:field`
- `--action <name>` - Push only matching actions; supports `table.action` or `table:action`
- `--report <name>` - Push only matching reports
- `--page <name>` - Push only matching pages
- `--script <name>` - Push only matching backend scripts

Targets and selectors can be repeated or passed as comma-separated values.

**Features:**
- **Smart deployment** - By default, only pushes changed/new files for faster deployments
- **Type-specific push** - Each customization type (objects, actions, scripts, reports, pages) has its own push logic
- **Hash tracking** - Successfully pushed files are marked as unchanged to avoid redundant pushes
- **Validation** - Validates files before pushing (can be skipped with --skip-validation)
- **Testing** - Runs npm test before pushing (can be skipped with --skip-tests)
- **Detailed feedback** - Shows which files were pushed and any errors encountered

**Push Process:**
1. **Validation** - Validates changed files (or all files with --all)
2. **Testing** - Runs npm test to ensure code quality
3. **Deployment** - Pushes files to platform via API
4. **Hash Update** - Updates file hashes after successful push

**Examples:**
```bash
# Standard push - only changed files with validation and testing
bizmanage push

# Push all files (full deployment)
bizmanage push --all

# Push skipping tests (faster, but not recommended for production)
bizmanage push --skip-tests

# Push skipping validation and tests (development only)
bizmanage push --skip-validation --skip-tests

# Push to specific environment
bizmanage push --alias production

# Push from custom project directory
bizmanage push --source /path/to/project

# Push only reports
bizmanage push --include reports

# Push actions for a specific object/view
bizmanage push --include actions --object customers

# Push a specific field
bizmanage push --field customers.status

# Push specific pages and scripts
bizmanage push --page /dashboards/team-overview --script recalculate-totals
```

## Project Structure

After running `bizmanage pull`, your local directory will be organized as follows:

```
./src/
├── reports/
│   ├── meta.json                 # Metadata for all reports
│   ├── sales-report.sql          # Report SQL code
│   └── user-analytics.sql
├── pages/
│   ├── meta.json                 # Metadata for all pages
│   ├── dashboard.html            # Page HTML/JS code
│   └── settings-page.html
├── backend-scripts/
│   ├── meta.json                 # Metadata for all scripts
│   ├── data-processor.js         # Backend script code
│   └── email-scheduler.js
└── objects/
    └── status-codes/
        ├── definition.json
        ├── fields/
        │   ├── internal_name.json
        │   └── display_name.json
        ├── actions/
        └── data/
            ├── default-statuses.json   # JSON object or array of records, upserted by internal_name
            └── archived.json
```

Each `meta.json` file contains:
- Scope information (reports, pages, backend-scripts, fields)
- List of items with their metadata
- Generation timestamp
- File mappings

## Version Control Strategy

**Your Bizmanage project repository is the source of truth. Commit the customization files in `src/`.**

The intended workflow is:

1. `bizmanage pull` writes the current platform state into your local codebase
2. You review, edit, branch, diff, and commit those files in git
3. `bizmanage push` deploys the contents of that codebase back to Bizmanage

### What should be committed

- `src/objects/` - Table/view definitions, fields, actions, and optional `data/` seed records for master tables
- `src/backend/` - Backend scripts
- `src/reports/` - SQL reports
- `src/pages/` - Custom pages
- `bizmanage.config.json` - Project-level configuration for the Bizmanage project

### What should be ignored

- `.bizmanage/` - Local cache and internal CLI state
- `.bizmanage/file-hashes.json` - Hash cache used for change detection
- Standard local-only files such as `node_modules/`, logs, editor settings, and `.env*`

### Why the hash cache is ignored

`.bizmanage/file-hashes.json` is not source code. It is local operational state used by the CLI to detect what changed between pull and push operations. It can always be rebuilt, and committing it would create noisy diffs and inconsistent cache state across teammates.

### Recommended workflow

```bash
git clone your-repo
cd your-repo
npm install

# Authenticate to the target instance
bizmanage login

# Pull the current platform state into the repo
bizmanage pull --init

# Review and edit tracked files in src/
git status

# Commit your customization changes
git add src bizmanage.config.json
git commit -m "Update Bizmanage customizations"

# Deploy the committed codebase back to the platform
bizmanage push
```

## Metadata Schema

### Backend Script Metadata Example

```json
{
  "description": "A script that processes user data",
  "version": "1.0.0",
  "author": "developer@company.com",
  "tags": ["data-processing", "automation"],
  "entryPoint": "processUserData",
  "dependencies": ["lodash", "moment"],
  "permissions": ["read", "write"],
  "schedule": {
    "enabled": true,
    "cron": "0 2 * * *",
    "timezone": "UTC"
  },
  "timeout": 300,
  "memory": 512,
  "retryPolicy": {
    "maxRetries": 3,
    "retryDelay": 1000,
    "exponentialBackoff": true
  }
}
```

## Development

### Setup for Development

1. **Clone the repository:**
   ```bash
   git clone <repository-url>
   cd bizmanage-cli
   ```

2. **Install dependencies:**
   ```bash
   npm install
   ```

3. **Start development mode:**
   ```bash
   npm run dev
   ```

4. **Link for local testing:**
   ```bash
   npm run build
   npm link
   ```

### Available Scripts

- `npm run build` - Build TypeScript to JavaScript
- `npm run dev` - Watch mode for development
- `npm start` - Run the CLI locally
- `npm test` - Run tests
- `npm run test:watch` - Run tests in watch mode
- `npm run lint` - Lint the code
- `npm run lint:fix` - Fix linting issues

### Testing

Create tests in the `tests/` directory:

```bash
npm test
```

For continuous testing during development:

```bash
npm run test:watch
```

## Publishing

### Prerequisites

1. **Create npm account**: Sign up at [npmjs.com](https://www.npmjs.com/)

2. **Login to npm**:
   ```bash
   npm login
   ```

3. **Verify your email** with npm if you haven't already

4. **Update package.json**:
   - Set your name and email in the "author" field
   - Update repository URLs to match your GitHub repo
   - Verify the package name is available on npm

### Publication Steps

1. **Run pre-publish validation**:
   ```bash
   npm run publish-check
   ```

2. **Update version** (choose appropriate bump):
   ```bash
   npm version patch  # Bug fixes (1.0.0 → 1.0.1)
   npm version minor  # New features (1.0.0 → 1.1.0)  
   npm version major  # Breaking changes (1.0.0 → 2.0.0)
   ```

3. **Publish to npm**:
   ```bash
   npm publish
   ```

4. **Verify publication**:
   ```bash
   npm info bizmanage-cli
   ```

### Automated Publishing with GitHub Actions

Create `.github/workflows/publish.yml`:

```yaml
name: Publish to NPM

on:
  release:
    types: [created]

jobs:
  publish:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - uses: actions/setup-node@v3
        with:
          node-version: '18'
          registry-url: 'https://registry.npmjs.org'
      - run: npm ci
      - run: npm run build
      - run: npm test
      - run: npm publish
        env:
          NODE_AUTH_TOKEN: ${{ secrets.NPM_TOKEN }}
```

### Beta/Alpha Releases

For pre-release versions:

```bash
# Create beta version
npm version prerelease --preid=beta  # 1.0.0 → 1.0.1-beta.0
npm publish --tag beta

# Install beta version
npm install -g bizmanage-cli@beta
```

## Configuration

### Verbosity and Debugging

The CLI supports multiple verbosity levels to help with debugging and development:

```bash
# Default logging (INFO level) - shows basic operations
bizmanage login

# Silent mode - only shows errors
bizmanage login --silent

# Verbose mode - shows INFO level messages
bizmanage login -v
bizmanage login --verbose

# Very verbose mode - shows DEBUG level messages
bizmanage login -vv
bizmanage login --very-verbose

# Extra verbose mode - shows TRACE level messages (maximum detail)
bizmanage login -vvv
bizmanage login --extra-verbose

# BizManage wire debug - prints every request, response, and error message
bizmanage login -vvvv
bizmanage login --bizmanage-debug

# Debug mode - same as very verbose, useful for development
bizmanage login --debug

# Include timestamps in log output
bizmanage login --log-timestamps

# Combine options for detailed debugging
bizmanage login -vv --log-timestamps
```

**Log Levels:**
- **ERROR** (`--silent`): Only critical errors
- **WARN** (default): Errors and warnings
- **INFO** (`-v`): Errors, warnings, and informational messages
- **DEBUG** (`-vv`, `--debug`): All above plus service details
- **TRACE** (`-vvv`): Maximum verbosity including internal operations
- **BIZMANAGE** (`-vvvv`, `--bizmanage-debug`): All above plus every BizManage request, response, and API error message

**Features:**
- Built on [Winston](https://github.com/winstonjs/winston) for robust logging
- Automatic header sanitization for security (API keys are redacted)
- Color-coded output for easy reading
- Structured data logging in JSON format for complex objects
- Response time tracking for API calls
- Child loggers with prefixes for different services

The CLI stores authentication configurations in `~/.bizmanage/config.json`. This allows you to manage multiple environments:

```json
{
  "default": {
    "instanceUrl": "https://api.bizmanage.com",
    "apiKey": "your-api-key"
  },
  "development": {
    "instanceUrl": "https://dev-api.bizmanage.com",
    "apiKey": "dev-api-key"
  },
  "production": {
    "instanceUrl": "https://prod-api.bizmanage.com",
    "apiKey": "prod-api-key"
  }
}
```

## API Integration

The CLI communicates with the Bizmanage platform through REST API endpoints:

- `GET /api/customizations/{scope}` - Fetch customizations
- `POST /api/customizations/deploy` - Deploy customizations
- `GET /api/auth/validate` - Validate authentication

## Validation

All metadata files are validated using Zod schemas before deployment:

- **Required fields:** description, version, author, tags
- **Version format:** Must follow semver (e.g., "1.0.0")
- **Type-specific validation:** Each customization type has its own schema
- **File integrity:** Ensures all referenced files exist

## Error Handling

The CLI provides detailed error messages for common issues:

- Authentication failures
- Network connectivity problems
- Validation errors with specific field information
- Test failures with output
- File system errors

## Troubleshooting

### Common Issues

1. **Authentication Error:**
   ```bash
   # Re-authenticate
   bizmanage logout
   bizmanage login
   ```

2. **Validation Failures:**
   ```bash
   # Check metadata format
   bizmanage push --skip-tests  # To isolate validation issues
   ```

3. **Test Failures:**
   ```bash
   # Run tests separately
   npm test
   ```

4. **Network Issues:**
   - Check your internet connection
   - Verify the instance URL is correct
   - Ensure API endpoints are accessible

### Getting Help

- Check the command help: `bizmanage <command> --help`
- Review error messages for specific guidance
- Ensure all dependencies are properly installed

## License

MIT

## Contributing

1. Fork the repository
2. Create a feature branch: `git checkout -b feature-name`
3. Make your changes
4. Add tests for new functionality
5. Run the test suite: `npm test`
6. Run the linter: `npm run lint`
7. Commit your changes: `git commit -am 'Add some feature'`
8. Push to the branch: `git push origin feature-name`
9. Submit a pull request

### Development Guidelines

- Follow TypeScript best practices
- Add JSDoc comments for public APIs
- Write tests for new features
- Update documentation as needed
- Follow the existing code style

### Code Style

This project uses ESLint and TypeScript for code quality. Run:

```bash
npm run lint        # Check for issues
npm run lint:fix    # Fix auto-fixable issues
```

## Changelog

### v1.0.0
- Initial release
- Login/logout functionality with multi-alias support
- Pull customizations from platform
- Push customizations with validation and testing
- Comprehensive Zod schema validation
- CLI with colored output and loading indicators

## Support

- 📧 **Issues**: [GitHub Issues](https://github.com/yourusername/bizmanage-cli/issues)
- 📖 **Documentation**: [README.md](https://github.com/yourusername/bizmanage-cli#readme)
- 💬 **Discussions**: [GitHub Discussions](https://github.com/yourusername/bizmanage-cli/discussions)

## Security

If you discover a security vulnerability, please send an email to security@yourcompany.com instead of using the issue tracker.

## Acknowledgments

- Built with [Commander.js](https://github.com/tj/commander.js/) for CLI framework
- Uses [Inquirer.js](https://github.com/SBoudrias/Inquirer.js/) for interactive prompts
- Validation powered by [Zod](https://github.com/colinhacks/zod)
- File operations with [fs-extra](https://github.com/jprichardson/node-fs-extra)
