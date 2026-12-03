/**
 * Demo data for local development and review: one admin, three users, ~30 books.
 * Idempotent (safe to re-run). Refuses to run in production: no default logins outside dev.
 */
import 'dotenv/config';
import { PasswordHasher } from '@nestjs/authentication';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient, type Role } from '../src/generated/prisma/client.js';

if (process.env.NODE_ENV === 'production') {
  throw new Error('Refusing to seed demo accounts in production');
}

const DEMO_PASSWORD = 'bookswap123';

// `default=false`: Open Library answers 404 instead of a blank pixel, so the web shows its generated cover.
const cover = (isbn: string) => `https://covers.openlibrary.org/b/isbn/${isbn}-L.jpg?default=false`;

const demoUsers: { email: string; name: string; role: Role; books: [string, string, string?][] }[] = [
  { email: 'admin@bookswap.dev', name: 'Admin', role: 'ADMIN', books: [] },
  {
    email: 'olena@bookswap.dev',
    name: 'Olena Kovalenko',
    role: 'USER',
    books: [
      ['Dune', 'Frank Herbert', '9780441172719'],
      ['1984', 'George Orwell', '9780451524935'],
      ['The Hobbit', 'J.R.R. Tolkien', '9780547928227'],
      ['Pride and Prejudice', 'Jane Austen', '9780141439518'],
      ['Foundation', 'Isaac Asimov', '9780553293357'],
      ['Neuromancer', 'William Gibson', '9780441569595'],
      ['The Little Prince', 'Antoine de Saint-Exupéry', '9780156012195'],
      ['Shadows of Forgotten Ancestors', 'Mykhailo Kotsiubynsky'],
      ['Kobzar', 'Taras Shevchenko'],
      ['Never Let Me Go', 'Kazuo Ishiguro', '9781400078776'],
    ],
  },
  {
    email: 'taras@bookswap.dev',
    name: 'Taras Melnyk',
    role: 'USER',
    books: [
      ['Clean Code', 'Robert C. Martin', '9780132350884'],
      ['The Pragmatic Programmer', 'David Thomas, Andrew Hunt', '9780135957059'],
      ['Thinking, Fast and Slow', 'Daniel Kahneman', '9780374533557'],
      ['Sapiens', 'Yuval Noah Harari', '9780062316097'],
      ['Atomic Habits', 'James Clear', '9780735211292'],
      ['The Martian', 'Andy Weir', '9780553418026'],
      ['Project Hail Mary', 'Andy Weir', '9780593135204'],
      ['Educated', 'Tara Westover', '9780399590504'],
      ['Boarding School', 'Serhiy Zhadan'],
      ['Fahrenheit 451', 'Ray Bradbury', '9781451673319'],
    ],
  },
  {
    email: 'iryna@bookswap.dev',
    name: 'Iryna Shevchuk',
    role: 'USER',
    books: [
      ['The Great Gatsby', 'F. Scott Fitzgerald', '9780743273565'],
      ['To Kill a Mockingbird', 'Harper Lee', '9780061120084'],
      ['Crime and Punishment', 'Fyodor Dostoevsky', '9780143058144'],
      ['Brave New World', 'Aldous Huxley', '9780060850524'],
      ['The Catcher in the Rye', 'J.D. Salinger', '9780316769488'],
      ['Norwegian Wood', 'Haruki Murakami', '9780375704024'],
      ['Kafka on the Shore', 'Haruki Murakami', '9781400079278'],
      ['The Road', 'Cormac McCarthy', '9780307387899'],
      ['The Name of the Wind', 'Patrick Rothfuss', '9780756404741'],
      ['The Alchemist', 'Paulo Coelho', '9780062315007'],
    ],
  },
];

const connectionString = process.env.DATABASE_URL;
if (!connectionString) {
  throw new Error('DATABASE_URL is not set');
}
const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString }) });

try {
  const passwordHash = await new PasswordHasher().hash(DEMO_PASSWORD);
  for (const { email, name, role, books } of demoUsers) {
    const user = await prisma.user.upsert({
      where: { email },
      update: {},
      create: { email, name, role, passwordHash },
      select: { id: true, _count: { select: { books: true } } },
    });
    if (user._count.books === 0 && books.length > 0) {
      await prisma.book.createMany({
        data: books.map(([bookName, author, isbn]) => ({
          name: bookName,
          author,
          photoUrl: isbn ? cover(isbn) : null,
          ownerId: user.id,
        })),
      });
    }
  }
  console.info(`Seeded ${demoUsers.length} demo accounts (password: ${DEMO_PASSWORD})`);
} finally {
  await prisma.$disconnect();
}
