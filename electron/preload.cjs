const { contextBridge, ipcRenderer } = require('electron');

// Expose safe Electron APIs to the renderer (React app)
contextBridge.exposeInMainWorld('electronAPI', {
    // Check if running inside Electron
    isElectron: true,

    // Open a native folder-picker dialog, returns the chosen path or null
    openFolder: () => ipcRenderer.invoke('dialog:openFolder'),

    // Read directory contents: returns [{ name, isDirectory, path }]
    readDir: (dirPath) => ipcRenderer.invoke('fs:readDir', dirPath),

    // Read a file and return its text content
    readFile: (filePath) => ipcRenderer.invoke('fs:readFile', filePath),

    // Write text content to a file
    writeFile: (filePath, content) => ipcRenderer.invoke('fs:writeFile', filePath, content),

    // Listen for the "Open Folder" menu event triggered from the app menu
    onMenuOpenFolder: (callback) => {
        ipcRenderer.on('menu-open-folder', (_event, folderPath) => callback(folderPath));
    },
});
