// Password hashing uses node:crypto argon2, which older Node versions do not have.
const [major, minor] = process.versions.node.split('.').map(Number);
if (major < 24 || (major === 24 && minor < 7)) {
  console.error(`NearbyNow needs Node 24.7 or newer, this is ${process.versions.node}. Run: nvm use`);
  process.exit(1);
}
