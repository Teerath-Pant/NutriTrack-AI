import { writeBackup, type Folder } from '@/features/backup/auto';

jest.mock('expo-secure-store', () => ({}));
jest.mock('expo-file-system', () => ({ Directory: class {} }));

function folder(...names: string[]) {
  const files = new Map(names.map((name) => [name, 'old']));
  const entry = (name: string) => ({
    // Android hands back an encoded document address, not a plain path.
    uri: `content://docs/tree/primary%3ANT/document/primary%3ANT%2F${name}`,
    write: (text: string) => void files.set(name, text),
    delete: () => void files.delete(name),
  });
  const fake: Folder = {
    list: () => [...files.keys()].map(entry),
    createFile: (name) => {
      files.set(name, '');
      return entry(name);
    },
  };
  return { fake, files };
}

test('today is rewritten, a week of this install is kept, other files are left alone', async () => {
  const mine = ['01', '02', '03', '04', '05', '06', '07', '08'].map((d) => `nutritrack-ab-2026-12-${d}.json`);
  const { fake, files } = folder(...mine, 'nutritrack-zz-2026-11-01.json', 'photo.jpg');

  await writeBackup(fake, 'ab', '2026-12-08', 'new');

  expect(files.get('nutritrack-ab-2026-12-08.json')).toBe('new');
  expect([...files.keys()].sort()).toEqual([
    ...mine.slice(1), 'nutritrack-zz-2026-11-01.json', 'photo.jpg',
  ].sort());
});
