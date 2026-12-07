import Database from 'better-sqlite3';
import fs from 'fs';
import path from 'path';

const dataDir = path.resolve(process.cwd(), 'data');
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

const dbPath = path.join(dataDir, 'folio.db');
const db = new Database(dbPath);

db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    username TEXT NOT NULL UNIQUE,
    email TEXT NOT NULL UNIQUE,
    bio TEXT NOT NULL DEFAULT '',
    password_hash TEXT,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS posts (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    author_id INTEGER NOT NULL,
    title TEXT NOT NULL,
    slug TEXT NOT NULL UNIQUE,
    subtitle TEXT NOT NULL DEFAULT '',
    category TEXT NOT NULL,
    cover_image TEXT NOT NULL DEFAULT '',
    content TEXT NOT NULL,
    read_time INTEGER NOT NULL DEFAULT 1,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at TEXT NOT NULL DEFAULT (datetime('now')),
    FOREIGN KEY (author_id) REFERENCES users(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS comments (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    post_id INTEGER NOT NULL,
    author_id INTEGER NOT NULL,
    body TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    FOREIGN KEY (post_id) REFERENCES posts(id) ON DELETE CASCADE,
    FOREIGN KEY (author_id) REFERENCES users(id) ON DELETE CASCADE
  );

  CREATE INDEX IF NOT EXISTS idx_posts_author ON posts(author_id);
  CREATE INDEX IF NOT EXISTS idx_posts_category ON posts(category);
  CREATE INDEX IF NOT EXISTS idx_comments_post ON comments(post_id);
`);

export function seedInitialPublication(): void {
  const existingCount = db.prepare('SELECT COUNT(*) as count FROM posts').get() as { count: number };
  if (existingCount.count > 0) {
    return;
  }

  const insertAuthor = db.prepare(`
    INSERT INTO users (name, username, email, bio, password_hash)
    VALUES (?, ?, ?, ?, NULL)
  `);

  const insertPost = db.prepare(`
    INSERT INTO posts (author_id, title, slug, subtitle, category, cover_image, content, read_time, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const insertComment = db.prepare(`
    INSERT INTO comments (post_id, author_id, body, created_at)
    VALUES (?, ?, ?, ?)
  `);

  const seedTx = db.transaction(() => {
    const claire = insertAuthor.run(
      'Claire Beaumont',
      'claireb',
      'claire@foliopress.local',
      'Essays on software craftsmanship, calm tools, and long-form publishing.'
    );
    const marcus = insertAuthor.run(
      'Marcus Lindqvist',
      'mlindqvist',
      'marcus@foliopress.local',
      'Typographer and architectural historian examining print heritage in digital spaces.'
    );
    const sora = insertAuthor.run(
      'Sora Takahashi',
      'stakahashi',
      'sora@foliopress.local',
      'Product designer writing about physical material culture and quiet interfaces.'
    );

    const post1 = insertPost.run(
      claire.lastInsertRowid,
      'On Writing Software That Respects Quiet Attention',
      'on-writing-software-that-respects-quiet-attention',
      'Why the enduring tools of the next decade will trade relentless feeds for deliberate, unhurried reading and writing.',
      'Technology',
      '/src/assets/images/lead_editorial_studio_1796631580944.jpg',
      `Most modern software is engineered to interrupt. Every pixel competes for a micro-conversion, every corner flashes an unread count, and every reading surface is flanked by algorithmic detours designed to pull you away from the sentence in front of you.

Yet when we step back from metrics dashboards and look at the tools people genuinely treasure across decades, a different pattern emerges. A well-balanced fountain pen, a stitched linen notebook, or an indexed reference library never demands attention on its own schedule. It sits calmly on the desk until you bring an intention to it.

Designing digital publishing systems with that same restraint requires making structural decisions early. It means keeping navigation predictable, constraining line measures to roughly sixty-eight characters so the eye glides smoothly down the page, and treating whitespace not as empty real estate to be monetized, but as breathing room for thought.

In practice, building calmer platforms also means owning the full stack cleanly: explicit data schemas, predictable REST endpoints, and transparent authentication that puts authors in full control of their work. When readers arrive to leave a thoughtful comment, the conversation should feel like an exchange in the margins of a shared book rather than a shouting match in a crowded corridor.`,
      4,
      '2026-11-28 09:30:00',
      '2026-11-28 09:30:00'
    );

    const post2 = insertPost.run(
      marcus.lastInsertRowid,
      'What Metal Type Still Teaches Us About Digital Grids',
      'what-metal-type-still-teaches-us-about-digital-grids',
      'Five centuries of compositors setting lead slugs by hand established proportions that fluid CSS layouts are only now rediscovering.',
      'Design',
      '/src/assets/images/essay_typography_press_1796631581481.jpg',
      `Before layout lived inside browser viewports, every paragraph had physical mass. A compositor standing before a California job case could feel the weight of an em-quad in the palm of their hand and see immediately how leading altered the color of a printed page.

When early web design flattened everything into infinite vertical scrolls, much of that spatial discipline evaporated. Margins collapsed, headlines grew bloated to win clicks, and metadata became wrapped in bright little capsules that fragmented the reader's gaze.

Returning to classical editorial hierarchy solves half of today's interface clutter at once. Pair one expressive serif with one disciplined sans-serif. Separate secondary notes with quiet typographic dividers instead of heavy borders. Let photography carry the visual warmth while the surrounding paper stays neutral and calm.

Every grid decision is ultimately an act of hospitality toward the reader. When proportions are honest, the typography disappears and only the voice of the essay remains.`,
      3,
      '2026-11-24 14:15:00',
      '2026-11-24 14:15:00'
    );

    const post3 = insertPost.run(
      sora.lastInsertRowid,
      'Architecture as a Reading Room',
      'architecture-as-a-reading-room',
      'How daylight, timber acoustics, and clear sightlines shape the way communities gather to think together.',
      'Culture',
      '/src/assets/images/essay_modern_architecture_1796631582053.jpg',
      `Step inside a great civic library at four in the afternoon and the first thing you notice is not the collection—it is the quality of silence. Sunlight angles across travertine walls, footsteps soften against oak planks, and strangers share long tables in a state of mutual concentration.

Public digital spaces rarely study these architectural lessons. Too often we confuse engagement with noise, measuring success by velocity rather than depth of reflection. Yet online forums and comment sections flourish when they borrow the library's cues: clear attribution, chronological clarity, and room to revise your own thinking.

When a reading room works well, it turns solitary study into quiet civic life. You look up from a chapter, notice someone else absorbed in their own notes across the atrium, and feel subtly encouraged to stay with a difficult idea a little longer.`,
      3,
      '2026-11-19 11:00:00',
      '2026-11-19 11:00:00'
    );

    const post4 = insertPost.run(
      sora.lastInsertRowid,
      'Notes on Tactile Objects in an Ephemeral Medium',
      'notes-on-tactile-objects-in-an-ephemeral-medium',
      'Why hand-thrown stoneware and unbleached linen remain our sharpest metaphors for durable software craft.',
      'Craft',
      '/src/assets/images/essay_analog_craft_1796631582682.jpg',
      `A ceramicist cannot undo a firing without understanding clay, moisture, and kiln atmosphere. Every glaze carries subtle evidence of the hand that shaped it and the temperature it endured.

Software hides its seams much more easily, which tempts us to ship haste disguised as polish. Yet users always sense whether an application was assembled carelessly or shaped with patience. You feel it in whether forms validate clearly, whether edits persist reliably in the database, and whether an empty state invites action rather than confusion.

Craft is rarely about ornament. More often, it is about removing everything that does not serve the person using the tool.`,
      2,
      '2026-11-12 16:40:00',
      '2026-11-12 16:40:00'
    );

    insertComment.run(
      post1.lastInsertRowid,
      marcus.lastInsertRowid,
      'The parallel to a stitched notebook is spot on. Tools should wait patiently for the writer rather than demanding a daily streak.',
      '2026-11-28 11:15:00'
    );
    insertComment.run(
      post1.lastInsertRowid,
      sora.lastInsertRowid,
      'Constraining line width to ~68 characters makes such a dramatic difference for long-form essays on wide displays.',
      '2026-11-28 15:42:00'
    );
    insertComment.run(
      post2.lastInsertRowid,
      claire.lastInsertRowid,
      'Every time I strip away decorative pills and heavy card borders, the page immediately reads with twice as much authority.',
      '2026-11-25 08:20:00'
    );
    insertComment.run(
      post3.lastInsertRowid,
      claire.lastInsertRowid,
      'Chronological clarity in comment sections is underrated—it lets a real conversation unfold step by step.',
      '2026-11-20 10:05:00'
    );
  });

  seedTx();
}

export default db;
