import { defineConfig } from "vite";
import { resolve } from "node:path";

function siteRoutes() {
  const redirects = (req, res, next) => {
    const url = new URL(req.url, "http://localhost");
    const path = url.pathname;
    const query = url.search;
    const project = path.match(
      /^\/projects\/(flute-spacemania|rainystadium)(?:\/(.*))?$/i,
    );
    if (project) {
      const canonical = `/projects/${project[1].toLowerCase()}/${project[2] ?? ""}`;
      if (path !== canonical) {
        res.writeHead(301, { Location: canonical + query });
        return res.end();
      }
    }
    if (/^\/projects\/volzhskie-treli(?:\/|$)/i.test(path)) {
      const rest = path.replace(/^\/projects\/volzhskie-treli\/?/i, "");
      res.writeHead(301, {
        Location: `https://volzhskiyetreli.ru/${rest}${query}`,
      });
      return res.end();
    }
    if (/^\/meme\/?$/i.test(path) && path !== "/meme/") {
      res.writeHead(301, { Location: "/meme/" + query });
      return res.end();
    }
    if (path === "/") req.url = "/index.html" + query;
    else if (
      [
        "/meme/",
        "/projects/flute-spacemania/",
        "/projects/rainystadium/",
      ].includes(path)
    ) {
      req.url = path + "index.html" + query;
    }
    next();
  };
  const notFound = (req, res, next) => {
    if (
      ["/index.html", "/projects/flute-spacemania/index.html"].includes(
        new URL(req.url, "http://localhost").pathname,
      )
    )
      return next();
    res.writeHead(302, { Location: "/" });
    res.end();
  };
  const configure = (server) => {
    server.middlewares.use(redirects);
    return () => server.middlewares.use(notFound);
  };
  return {
    name: "site-routes",
    configureServer: configure,
    configurePreviewServer: configure,
  };
}

export default defineConfig({
  appType: "mpa",
  plugins: [siteRoutes()],
  build: {
    rollupOptions: {
      input: {
        home: resolve(import.meta.dirname, "index.html"),
        flute: resolve(
          import.meta.dirname,
          "projects/flute-spacemania/index.html",
        ),
      },
    },
  },
});
