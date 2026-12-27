// Keep the same app entry point on localhost and on a project subpath.
const app = new URL('./web/', location.href);
app.search = location.search;
app.hash = location.hash;
location.replace(app.href);
