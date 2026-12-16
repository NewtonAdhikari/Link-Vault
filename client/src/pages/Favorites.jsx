import Bookmarks from './Bookmarks.jsx';

// The favorites page is the same list restricted to isFavorite: true.
export default function Favorites() {
  return <Bookmarks favoritesOnly />;
}
