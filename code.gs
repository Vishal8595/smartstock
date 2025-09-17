// StockMaster Pro - Real-Time Database Script with Permanent Delete System
// IMPORTANT: Deploy as Web App with Execute as "Me" and Access "Anyone"
// https://script.google.com/macros/s/AKfycbz05knIMmhw_ajEBiniZHasc6dgNeVWEf-0OikfYOYPqcgmD9WEeOJUkbtKFZtR1M99/exec

function doGet(e) { 
  return handleRequest(e); 
}

function doPost(e) { 
  return handleRequest(e); 
}

function handleRequest(e) {
  try {
    // Get action from GET parameters (works better with CORS)
    const action = e.parameter.action || 'default';
    
    let result;
    switch (action) {
      case 'test': 
        result = handleTest(e);
        break;
      case 'sync': 
        result = handleSync(e);
        break;
      case 'upload':
        result = handleUpload(e);
        break;
      case 'uploadItems':
        result = handleUploadItems(e);
        break;
      case 'uploadTransactions':
        result = handleUploadTransactions(e);
        break;
      case 'uploadTombstones':
        result = handleUploadTombstones(e);
        break;
      case 'downloadAll':
        result = handleDownloadAll(e);
        break;
      case 'register': 
        result = handleDeviceRegister(e);
        break;
      case 'heartbeat': 
        result = handleHeartbeat(e);
        break;
      case 'getDevices': 
        result = handleGetDevices(e);
        break;
      default: 
        result = createResponse(true, 'StockMaster Pro Server Ready - Action: ' + action);
    }
    
    return result;
    
  } catch (error) {
    console.error('Error in handleRequest:', error);
    return createResponse(false, 'Server Error: ' + error.toString());
  }
}

function handleTest(e) {
  const deviceId = e.parameter.deviceId || 'unknown';
  const deviceName = e.parameter.deviceName || 'Unknown Device';
  
  console.log('Test request from:', deviceName, '(' + deviceId + ')');
  
  return createResponse(true, {
    message: 'Connection test successful! Server is working properly.',
    serverTime: new Date().toISOString(),
    deviceId: deviceId,
    deviceName: deviceName
  });
}

function handleSync(e) {
  try {
    // For GET requests, just return current data
    const spreadsheet = getOrCreateSpreadsheet();
    const itemsSheet = getOrCreateSheet(spreadsheet, 'Items');
    const serverItems = getSheetData(itemsSheet);
    
    return createResponse(true, { 
      items: serverItems,
      syncTime: new Date().toISOString(),
      itemCount: serverItems.length
    });
  } catch (error) {
    console.error('Sync error:', error);
    return createResponse(false, 'Sync failed: ' + error.toString());
  }
}

function handleUpload(e) {
  try {
    const itemsData = e.parameter.itemsData;
    if (!itemsData) {
      return createResponse(false, 'No data provided');
    }
    
    const items = JSON.parse(decodeURIComponent(itemsData));
    const spreadsheet = getOrCreateSpreadsheet();
    const itemsSheet = getOrCreateSheet(spreadsheet, 'Items');
    
    // Get existing data and merge
    const existingItems = getSheetData(itemsSheet);
    const mergedItems = mergeArrays(existingItems, items, 'id', 'updatedAt');
    
    // Save merged data
    saveSheetData(itemsSheet, mergedItems);
    
    return createResponse(true, {
      message: 'Data uploaded successfully',
      itemCount: mergedItems.length,
      uploadTime: new Date().toISOString()
    });
  } catch (error) {
    console.error('Upload error:', error);
    return createResponse(false, 'Upload failed: ' + error.toString());
  }
}

function handleUploadItems(e) {
  try {
    const itemsData = e.parameter.itemsData;
    const chunkIndex = parseInt(e.parameter.chunkIndex) || 0;
    const totalChunks = parseInt(e.parameter.totalChunks) || 1;
    
    if (!itemsData) {
      return createResponse(false, 'No items data provided');
    }
    
    const items = JSON.parse(itemsData);
    const spreadsheet = getOrCreateSpreadsheet();
    const itemsSheet = getOrCreateSheet(spreadsheet, 'Items');
    
    // Get existing data and merge
    const existingItems = getSheetData(itemsSheet);
    const mergedItems = mergeArrays(existingItems, items, 'id', 'updatedAt');
    
    // Save merged data
    saveSheetData(itemsSheet, mergedItems);
    
    return createResponse(true, {
      message: `Items chunk ${chunkIndex + 1}/${totalChunks} uploaded successfully`,
      itemCount: mergedItems.length,
      chunkIndex: chunkIndex,
      uploadTime: new Date().toISOString()
    });
  } catch (error) {
    console.error('Upload items error:', error);
    return createResponse(false, 'Upload items failed: ' + error.toString());
  }
}

function handleUploadTransactions(e) {
  try {
    const transactionsData = e.parameter.transactionsData;
    const chunkIndex = parseInt(e.parameter.chunkIndex) || 0;
    const totalChunks = parseInt(e.parameter.totalChunks) || 1;
    
    if (!transactionsData) {
      return createResponse(false, 'No transactions data provided');
    }
    
    const transactions = JSON.parse(transactionsData);
    const spreadsheet = getOrCreateSpreadsheet();
    const transactionsSheet = getOrCreateSheet(spreadsheet, 'Transactions');
    
    // Get existing data and merge
    const existingTransactions = getSheetData(transactionsSheet);
    const mergedTransactions = mergeArrays(existingTransactions, transactions, 'id', 'timestamp');
    
    // Save merged data
    saveSheetData(transactionsSheet, mergedTransactions);
    
    return createResponse(true, {
      message: `Transactions chunk ${chunkIndex + 1}/${totalChunks} uploaded successfully`,
      transactionCount: mergedTransactions.length,
      chunkIndex: chunkIndex,
      uploadTime: new Date().toISOString()
    });
  } catch (error) {
    console.error('Upload transactions error:', error);
    return createResponse(false, 'Upload transactions failed: ' + error.toString());
  }
}

function handleUploadTombstones(e) {
  try {
    const tombstonesData = e.parameter.tombstonesData;
    const chunkIndex = parseInt(e.parameter.chunkIndex) || 0;
    const totalChunks = parseInt(e.parameter.totalChunks) || 1;
    
    if (!tombstonesData) {
      return createResponse(false, 'No tombstones data provided');
    }
    
    const tombstones = JSON.parse(tombstonesData);
    const spreadsheet = getOrCreateSpreadsheet();
    const tombstonesSheet = getOrCreateSheet(spreadsheet, 'Tombstones');
    
    // Get existing tombstones and merge (no duplicates)
    const existingTombstones = getSheetData(tombstonesSheet);
    const mergedTombstones = mergeArrays(existingTombstones, tombstones, 'id', 'deletedAt');
    
    // Save merged tombstones
    saveSheetData(tombstonesSheet, mergedTombstones);
    
    return createResponse(true, {
      message: `Tombstones chunk ${chunkIndex + 1}/${totalChunks} uploaded successfully`,
      tombstoneCount: mergedTombstones.length,
      chunkIndex: chunkIndex,
      uploadTime: new Date().toISOString()
    });
  } catch (error) {
    console.error('Upload tombstones error:', error);
    return createResponse(false, 'Upload tombstones failed: ' + error.toString());
  }
}

function handleDownloadAll(e) {
  try {
    const spreadsheet = getOrCreateSpreadsheet();
    const itemsSheet = getOrCreateSheet(spreadsheet, 'Items');
    const transactionsSheet = getOrCreateSheet(spreadsheet, 'Transactions');
    const tombstonesSheet = getOrCreateSheet(spreadsheet, 'Tombstones');
    
    const items = getSheetData(itemsSheet);
    const transactions = getSheetData(transactionsSheet);
    const tombstones = getSheetData(tombstonesSheet);
    
    // Apply tombstone filtering on server side for efficiency
    const tombstoneIds = new Set(tombstones.map(t => t.id));
    const validItems = items.filter(item => !tombstoneIds.has(item.id));
    const validTransactions = transactions.filter(trans => !tombstoneIds.has(trans.id));
    
    return createResponse(true, {
      items: validItems,
      transactions: validTransactions,
      tombstones: tombstones,
      syncTime: new Date().toISOString(),
      itemCount: validItems.length,
      transactionCount: validTransactions.length,
      tombstoneCount: tombstones.length
    });
  } catch (error) {
    console.error('Download all error:', error);
    return createResponse(false, 'Download failed: ' + error.toString());
  }
}

function handleDeviceRegister(e) {
  try {
    // Get data from GET parameters
    const deviceId = e.parameter.deviceId;
    const deviceName = e.parameter.deviceName;
    
    if (!deviceId || !deviceName) {
      return createResponse(false, 'Missing device information');
    }
    
    const spreadsheet = getOrCreateSpreadsheet();
    const devicesSheet = getOrCreateSheet(spreadsheet, 'Devices');
    
    const deviceInfo = {
      deviceId: deviceId,
      deviceName: deviceName,
      lastSeen: new Date().toISOString(),
      status: 'online'
    };
    
    const devices = getSheetData(devicesSheet);
    const existingIndex = devices.findIndex(d => d.deviceId === deviceId);
    
    if (existingIndex >= 0) {
      devices[existingIndex] = deviceInfo;
    } else {
      devices.push(deviceInfo);
    }
    
    saveSheetData(devicesSheet, devices);
    return createResponse(true, 'Device registered successfully');
    
  } catch (error) {
    console.error('Device registration error:', error);
    return createResponse(false, 'Registration failed: ' + error.toString());
  }
}

function handleHeartbeat(e) {
  try {
    // Get data from GET parameters
    const deviceId = e.parameter.deviceId;
    
    if (!deviceId) {
      return createResponse(false, 'Missing device ID');
    }
    
    const spreadsheet = getOrCreateSpreadsheet();
    const devicesSheet = getOrCreateSheet(spreadsheet, 'Devices');
    
    const devices = getSheetData(devicesSheet);
    const deviceIndex = devices.findIndex(d => d.deviceId === deviceId);
    
    if (deviceIndex >= 0) {
      devices[deviceIndex].lastSeen = new Date().toISOString();
      devices[deviceIndex].status = 'online';
      saveSheetData(devicesSheet, devices);
    }
    
    return createResponse(true, 'Heartbeat received');
    
  } catch (error) {
    console.error('Heartbeat error:', error);
    return createResponse(false, 'Heartbeat failed: ' + error.toString());
  }
}

function handleGetDevices(e) {
  try {
    const spreadsheet = getOrCreateSpreadsheet();
    const devicesSheet = getOrCreateSheet(spreadsheet, 'Devices');
    const devices = getSheetData(devicesSheet);
    
    return createResponse(true, { devices: devices });
    
  } catch (error) {
    console.error('Get devices error:', error);
    return createResponse(false, 'Failed to get devices: ' + error.toString());
  }
}

function syncDataWithConflictResolution(spreadsheet, clientData) {
  const itemsSheet = getOrCreateSheet(spreadsheet, 'Items');
  const serverItems = getSheetData(itemsSheet);
  
  const mergedItems = mergeArrays(serverItems, clientData.items || [], 'id', 'updatedAt');
  saveSheetData(itemsSheet, mergedItems);
  
  return { 
    items: mergedItems,
    syncTime: new Date().toISOString(),
    itemCount: mergedItems.length
  };
}

function mergeArrays(serverArray, clientArray, idField, timestampField) {
  const merged = [...serverArray];
  
  clientArray.forEach(clientItem => {
    const existingIndex = merged.findIndex(item => item[idField] === clientItem[idField]);
    
    if (existingIndex >= 0) {
      // Compare timestamps to determine which version is newer
      const serverTimestamp = new Date(merged[existingIndex][timestampField] || 0);
      const clientTimestamp = new Date(clientItem[timestampField] || 0);
      
      if (clientTimestamp >= serverTimestamp) {
        merged[existingIndex] = clientItem;
      }
    } else {
      merged.push(clientItem);
    }
  });
  
  return merged;
}

function getOrCreateSpreadsheet() {
  const fileName = 'StockMaster Pro Database';
  const files = DriveApp.getFilesByName(fileName);
  
  if (files.hasNext()) {
    return SpreadsheetApp.openById(files.next().getId());
  } else {
    const spreadsheet = SpreadsheetApp.create(fileName);
    console.log('Created new spreadsheet:', spreadsheet.getId());
    return spreadsheet;
  }
}

function getOrCreateSheet(spreadsheet, sheetName) {
  let sheet = spreadsheet.getSheetByName(sheetName);
  if (!sheet) {
    sheet = spreadsheet.insertSheet(sheetName);
    console.log('Created new sheet:', sheetName);
  }
  return sheet;
}

function getSheetData(sheet) {
  try {
    const range = sheet.getDataRange();
    if (range.getNumRows() <= 1) return [];
    
    const values = range.getValues();
    const headers = values[0];
    const data = [];
    
    for (let i = 1; i < values.length; i++) {
      const row = {};
      headers.forEach((header, index) => {
        row[header] = values[i][index];
      });
      data.push(row);
    }
    
    return data;
  } catch (error) {
    console.error('Error reading sheet data:', error);
    return [];
  }
}

function saveSheetData(sheet, data) {
  try {
    sheet.clear();
    
    if (data.length === 0) return;
    
    const headers = Object.keys(data[0]);
    const values = [headers];
    
    data.forEach(item => {
      const row = headers.map(header => item[header] || '');
      values.push(row);
    });
    
    sheet.getRange(1, 1, values.length, headers.length).setValues(values);
    console.log('Saved', data.length, 'rows to sheet:', sheet.getName());
    
  } catch (error) {
    console.error('Error saving sheet data:', error);
    throw error;
  }
}

function createResponse(success, data) {
  const response = {
    success: success,
    data: data,
    timestamp: new Date().toISOString()
  };
  
  return ContentService
    .createTextOutput(JSON.stringify(response))
    .setMimeType(ContentService.MimeType.JSON);
}
