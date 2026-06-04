//#endregion
//#region electron/preload.js
var { contextBridge, ipcRenderer } = (/* @__PURE__ */ ((x) => typeof require !== "undefined" ? require : typeof Proxy !== "undefined" ? new Proxy(x, { get: (a, b) => (typeof require !== "undefined" ? require : a)[b] }) : x)(function(x) {
	if (typeof require !== "undefined") return require.apply(this, arguments);
	throw Error("Calling `require` for \"" + x + "\" in an environment that doesn't expose the `require` function. See https://rolldown.rs/in-depth/bundling-cjs#require-external-modules for more details.");
}))("electron");
contextBridge.exposeInMainWorld("electronAPI", {
	connectMongo: (uri) => ipcRenderer.invoke("mongo:connect", uri),
	getMongoStatus: () => ipcRenderer.invoke("mongo:status"),
	loadMongoData: (collection) => ipcRenderer.invoke("mongo:load", collection),
	saveMongoData: (collection, data) => ipcRenderer.invoke("mongo:save", collection, data),
	syncMongoData: (allData) => ipcRenderer.invoke("mongo:sync", allData)
});
//#endregion
