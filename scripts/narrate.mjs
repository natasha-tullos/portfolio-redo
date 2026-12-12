// Records every story page in stories.js with Natasha's ElevenLabs voice clone,
// so the site can play narration without an API key in the browser.
//
//   node scripts/narrate.mjs            record new or changed pages
//   node scripts/narrate.mjs --dry-run  list what would be recorded, call nothing
//   node scripts/narrate.mjs --force    re-record every page
//
// Reads ELEVENLABS_API_KEY from .env (the key needs text-to-speech access).
// Unchanged pages are skipped using audio/stories/manifest.json, so re-running
// only spends credits on text you edited.
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const outDir = join(root, 'audio', 'stories');
const manifestPath = join(outDir, 'manifest.json');
const dryRun = process.argv.includes('--dry-run');
const force = process.argv.includes('--force');

// Match the settings of the sample that sounded most like Natasha
// (Eleven v4, stability 50%, similarity 100%, clone strength 100%) and her
// name's pronunciation dictionary.
const voiceId = 'fs4Ofr0ebkmSWn27FUFT';
const request = {
  model_id: 'eleven_v4',
  voice_settings: { stability: 0.5, similarity_boost: 1.0, clone_strength: 1.0 },
  pronunciation_dictionary_locators: [{ pronunciation_dictionary_id: 'PRhjsZA98kTPlCr1WdfT' }]
};

const stories = new Function(readFileSync(join(root, 'stories.js'), 'utf8') + '\nreturn stories;')();

// Emoji are for the page; spoken aloud they'd be read out or skipped awkwardly.
const spoken = text => text.replace(/\p{Extended_Pictographic}️?/gu, '').replace(/\s+/g, ' ').trim();

function apiKey() {
  if (process.env.ELEVENLABS_API_KEY) return process.env.ELEVENLABS_API_KEY;
  const env = join(root, '.env');
  if (existsSync(env)) {
    const line = readFileSync(env, 'utf8').split('\n').find(l => l.startsWith('ELEVENLABS_API_KEY='));
    if (line) return line.slice('ELEVENLABS_API_KEY='.length).trim().replace(/^["']|["']$/g, '');
  }
  throw new Error('ELEVENLABS_API_KEY is not set and not in .env');
}

mkdirSync(outDir, { recursive: true });
const manifest = existsSync(manifestPath) ? JSON.parse(readFileSync(manifestPath, 'utf8')) : {};
const pending = [];
for (const [key, { pages }] of Object.entries(stories)) {
  pages.forEach((page, index) => {
    const file = `${key}-${index}.mp3`;
    const text = spoken(page);
    const hash = createHash('sha256').update(JSON.stringify({ voiceId, request, text })).digest('hex');
    if (force || manifest[file] !== hash || !existsSync(join(outDir, file))) pending.push({ file, text, hash });
  });
}

const characters = pending.reduce((sum, { text }) => sum + text.length, 0);
console.log(`${pending.length} page(s) to record, ${characters} characters.`);
for (const { file, text } of pending) console.log(`  ${file}: ${text.slice(0, 70)}${text.length > 70 ? '…' : ''}`);
if (dryRun || pending.length === 0) process.exit(0);

const key = apiKey();
for (const { file, text, hash } of pending) {
  const response = await fetch(
    `https://api.elevenlabs.io/v1/text-to-speech/${voiceId}?output_format=mp3_44100_128`,
    {
      method: 'POST',
      headers: { 'xi-api-key': key, 'Content-Type': 'application/json', Accept: 'audio/mpeg' },
      body: JSON.stringify({ text, ...request })
    }
  );
  if (!response.ok) {
    console.error(`Failed on ${file}: ${response.status} ${await response.text()}`);
    process.exit(1);
  }
  writeFileSync(join(outDir, file), Buffer.from(await response.arrayBuffer()));
  manifest[file] = hash;
  writeFileSync(manifestPath, JSON.stringify(manifest, null, 2) + '\n');
  console.log(`Recorded ${file}`);
}
