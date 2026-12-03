const dateFormat = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });

/** `3 Dec 2026` */
export const formatDate = (isoDate: string) => dateFormat.format(new Date(isoDate));

/** `1 book`, `3 books` */
export const pluralize = (count: number, singular: string, plural = `${singular}s`) =>
  `${count} ${count === 1 ? singular : plural}`;
