const fs = require('fs');
const path = require('path');
const AdmZip = require('adm-zip');
const { spawn } = require('child_process');

const BASE = path.resolve(__dirname, '..', '..', 'projects');

function ensureProjectsDir() {
  if (!fs.existsSync(BASE)) fs.mkdirSync(BASE, { recursive: true });
}

function getProjectPath(projectId) {
  ensureProjectsDir();
  return path.join(BASE, String(projectId));
}

async function saveZip(buffer, projectId) {
  ensureProjectsDir();
  const dest = getProjectPath(projectId);
  if (!fs.existsSync(dest)) fs.mkdirSync(dest, { recursive: true });
  // write buffer to a temp file and extract
  const tmpZip = path.join(dest, 'upload.zip');
  await fs.promises.writeFile(tmpZip, buffer);
  const zip = new AdmZip(tmpZip);
  // extract to dest, but avoid absolute paths in entries
  zip.getEntries().forEach((entry) => {
    const entryName = entry.entryName.replace(/^(?:\/+|(?:\.\.)+)/, '');
    const target = path.join(dest, entryName);
    if (entry.isDirectory) {
      if (!fs.existsSync(target)) fs.mkdirSync(target, { recursive: true });
    } else {
      const dir = path.dirname(target);
      if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
      fs.writeFileSync(target, entry.getData());
    }
  });
  // cleanup tmp zip
  try { fs.unlinkSync(tmpZip); } catch (e) { }
  return dest;
}

function validateRepoUrl(repoUrl) {
  if (!repoUrl) return false;
  // allow https, http, git@github.com: and ssh urls
  return /^(https?:\/\/|git@|ssh:\/\/)/.test(repoUrl);
}

function cloneRepo(repoUrl, projectId) {
  return new Promise((resolve, reject) => {
    if (!validateRepoUrl(repoUrl)) return reject(new Error('invalid repo url'));
    const dest = getProjectPath(projectId);
    if (!fs.existsSync(dest)) fs.mkdirSync(dest, { recursive: true });
    // run: git clone --depth 1 --no-tags <repoUrl> <dest>
    const args = ['clone', '--depth', '1', '--no-tags', repoUrl, dest];
    const git = spawn('git', args, { stdio: 'inherit' });
    git.on('error', (err) => reject(err));
    git.on('close', (code) => {
      if (code === 0) return resolve(dest);
      return reject(new Error('git clone failed with code ' + code));
    });
  });
}

module.exports = { saveZip, cloneRepo, getProjectPath };
