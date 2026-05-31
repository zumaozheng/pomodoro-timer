const { app, BrowserWindow, ipcMain, Notification } = require('electron')
const path = require('path')

if (process.platform === 'win32') {
  app.setAppUserModelId(app.name)
}

function createWindow() {
  const win = new BrowserWindow({
    width: 360,
    height: 500,
    resizable: false,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false
    }
  })

  win.loadFile('renderer/index.html')
}

app.whenReady().then(() => {
  createWindow()

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow()
  })
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit()
})

ipcMain.on('notify', (event, { title, body }) => {
  new Notification({ title, body }).show()
})
