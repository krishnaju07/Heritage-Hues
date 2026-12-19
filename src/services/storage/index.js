/* Storage (ARCHITECTURE §10.1): validated repositories over IndexedDB with an in-memory fallback. */
export { createKvStore } from './kvStore.js';
export {
  DATABASE_NAMES,
  databases,
  isPersistent,
  checkPersistence,
  clearAllStorage,
} from './databases.js';
export {
  projectRepo,
  thumbnailRepo,
  createProjectRepo,
  createThumbnailRepo,
  byUpdatedDesc,
} from './projectRepo.js';
export {
  collectionRepo,
  assetRepo,
  savedMotifRepo,
  createCollectionRepo,
  createAssetRepo,
  createSavedMotifRepo,
} from './libraryRepos.js';
