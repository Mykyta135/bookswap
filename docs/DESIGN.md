# BookSwap — Design

## Direction: "book cloth"

The colours of library bindings: a grey-green book-board ground, bottle-green cloth, date-stamp red.
Content-first — the covers are the loudest colour, the UI stays quiet around them.
Avoid the generic AI look: no purple/blue gradients, no glassmorphism, no emoji as icons, no hero with stock
illustration, no centred-everything landing, no cream + terracotta.

Tokens live in `apps/web/src/app/globals.css` (light only; the app has no dark mode).

| Token       | Value     | Use                               |
| ----------- | --------- | --------------------------------- |
| background  | `#dadcd3` | page (book board)                 |
| card        | `#e8eae3` | cards, dialogs                    |
| foreground  | `#1b201d` | text                              |
| muted       | `#4a5148` | meta (author, dates)              |
| border      | `#b8bdb0` | 1 px hairlines, no heavy shadows  |
| input       | `#737b6d` | field borders (3.2:1)             |
| primary     | `#1f4a3a` | primary button, links, focus ring |
| destructive | `#a3271f` | delete only                       |

Every text pair passes WCAG AA (lowest 5.3:1).

- **Type:** headings — _Literata_ (book serif with optical sizes), UI/body — _Golos Text_; both via `next/font`
  with Cyrillic. Scale: 14 / 16 / 20 / 28 / 40.
- **Radius:** 4 px controls, 6 px cards. **Spacing:** 4-px grid, page max-width 1200 px, gutters 16/24/32.
- **Elevation:** borders first; a soft shadow only on hover of a book card and on dialogs.
- **Motion:** 150 ms ease-out on hover/press; skeleton shimmer; nothing bouncy.
- **Icons:** `lucide-react`, 16/20 px, stroke 1.75.

## Components (shadcn/ui + own)

Primitives: Button, Input, Label, Form, Card, Dialog, AlertDialog, DropdownMenu, Table, Badge, Avatar,
Skeleton, Tooltip, Sonner (toasts), Pagination.

Own components:

- **BookCover** — 2:3 aspect ratio; if no photo/broken URL → generated cover: deterministic colour from
  the book id, title in serif + author small. The grid never shows a broken image.
- **BookCard** — cover, name (2-line clamp), author (muted), owner avatar + name. Whole card is a link.
- **BookGrid** — 2 / 3 / 4 / 6 columns at 375 / 768 / 1024 / 1440.
- **SearchToolbar** — search input (debounce 300 ms, `/` focuses it), sort select (A→Z / Z→A), result count.
- **EmptyState** — icon, one sentence, one action ("No books yet — Add your first book").
- **ConfirmDeleteDialog** — names the thing being deleted ("Delete «Dune»?").
- **UserMenu** — avatar dropdown: My books, Profile, Admin (role = ADMIN only), Log out.

## Pages

| Page                                  | Layout & behaviour                                                                                                                                                                                                                                                                                                                                     |
| ------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `/login`, `/register`                 | Split screen ≥ 1024 px: form left, cover collage right; single column on mobile. Inline field errors, submit disabled while pending, server error in a form-level alert. After login → `?next=` or `/books`.                                                                                                                                           |
| `/books`                              | Title + SearchToolbar + BookGrid + Pagination. Query/sort/page in the URL. Skeleton grid on load; "Nothing found for «x»" with "Clear search".                                                                                                                                                                                                         |
| `/books/:id`                          | Two columns: large cover left; name (serif 40), author, owner card, added date right. Exchange CTA states: guest → "Log in to request"; own book → hidden, shows "This is your book" + "Manage"; no books → disabled + hint "Add a book to offer in exchange"; already requested → "Request sent ✓" disabled; success → toast "Email sent to <owner>". |
| `/me/books`                           | Header with count + "Add book" (opens Dialog). Form: name, author, photo as tabs **Link / Upload** with live preview. Grid with per-card menu (Edit, Delete → confirm).                                                                                                                                                                                |
| `/profile`                            | Left: avatar (upload), name, email form. Right: stats (books, requests received) + "Exchange requests" list, unread first, with requester, their book list, "Reply by email" (`mailto:`), "Mark as read". Unread count badge in the header.                                                                                                            |
| `/admin`                              | Tabs Users. Table: avatar+name, email, role badge, books count, created; search, pagination; "Add user" dialog (name, email, password, role); row menu: Edit, Delete (disabled for self).                                                                                                                                                              |
| `/forgot-password`, `/reset-password` | Single card. Always shows "If the email exists, we sent a link" (no enumeration).                                                                                                                                                                                                                                                                      |
| `not-found`, `error`                  | Friendly, with a way back to `/books`.                                                                                                                                                                                                                                                                                                                 |

## UX rules

- Every async view has **loading, empty, error** states. No layout shift: skeletons match final sizes.
- Every mutation gives feedback: toast on success, inline message on validation error, toast on network error.
- Destructive actions always confirm and name the object.
- Forms: labels always visible (no placeholder-only), errors under the field, Enter submits, autofocus the first field.
- Accessibility: semantic landmarks, visible focus ring (primary, 2 px offset), alt text = book name,
  contrast ≥ 4.5:1, all actions keyboard-reachable, `aria-live` for toasts.
- Responsive check at **375 / 768 / 1440** before calling a page done; zero console errors.
- Dates via `Intl.DateTimeFormat` (`3 Dec 2026`); UI copy in English, short and specific.
