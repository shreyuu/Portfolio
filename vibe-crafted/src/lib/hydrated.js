// False on the server and while the prerendered page hydrates, true from then
// on (and from the first render when there is nothing to hydrate: dev, tests).
// Gate anything the build can't know (the time, the theme, the URL, the kind of
// pointer) on it, so the first client render matches the prerendered HTML.

import React from "react";

const subscribe = () => () => {};

export const useHydrated = () => React.useSyncExternalStore(subscribe, () => true, () => false);
