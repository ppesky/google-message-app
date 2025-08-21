const { app, BrowserWindow, BrowserView, ipcMain } = require('electron')
const path = require('path')

let mainWindow
let views = []

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1200,
    height: 800,
    icon: path.join(__dirname, './icon.png'),
    webPreferences: {
      preload: path.join(__dirname, './preload.js'),
      nodeIntegration: false,
      contextIsolation: true
    }
  })

  mainWindow.loadFile(path.join(__dirname, './index.html'))

  mainWindow.on('resize', () => {
    views.forEach(v => resizeView(v.view, v.tabHeight))
  })
}

function resizeView(view, tabHeight = 40) {
  const { width, height } = mainWindow.getContentBounds()
  view.setBounds({ x:0, y:tabHeight, width, height: height - tabHeight })
  view.setAutoResize({ width:true, height:true })
}

async function createTab(partitionName = null, tabHeight = 40) {
  const partition = partitionName || `persist:google-session-${Date.now()}`
  const view = new BrowserView({
    webPreferences: { partition, nodeIntegration:false, contextIsolation:true }
  })
  views.push({ view, partition, tabHeight })

  // 화면에는 첫 탭만 표시
  if (views.length === 1) mainWindow.setBrowserView(view)

  resizeView(view, tabHeight)
  view.webContents.loadURL('https://messages.google.com/web/conversations')

  // DevTools 자동 오픈 제거

  return partition
}

async function closeTab(partition) {
  const index = views.findIndex(v => v.partition === partition)
  if (index !== -1) {
    mainWindow.removeBrowserView(views[index].view)
    views[index].view.destroy()
    views.splice(index,1)

    if(views.length>0) mainWindow.setBrowserView(views[0].view)
  }
}

async function showTab(partition) {
  const v = views.find(v => v.partition === partition)
  if(v){
    mainWindow.setBrowserView(v.view)
    resizeView(v.view, v.tabHeight)
  }
}

app.whenReady().then(createWindow)
app.on('window-all-closed', () => { if(process.platform !== 'darwin') app.quit() })
app.on('activate', () => { if(BrowserWindow.getAllWindows().length===0) createWindow() })

// IPC
ipcMain.handle('create-tab', async (event, partition) => createTab(partition))
ipcMain.handle('close-tab', async (event, partition) => closeTab(partition))
ipcMain.handle('show-tab', async (event, partition) => showTab(partition))

module.exports = { createTab, closeTab, showTab, views }
