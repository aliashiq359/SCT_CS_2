import React, { useState, useRef, useEffect } from 'react';
import { Upload, Lock, Unlock, Download, Terminal, Cpu, Shield, Zap } from 'lucide-react';

export default function ImageEncryptionTool() {
  const [image, setImage] = useState(null);
  const [encryptedImage, setEncryptedImage] = useState(null);
  const [key, setKey] = useState('');
  const [operation, setOperation] = useState('xor');
  const [logs, setLogs] = useState([]);
  const [processing, setProcessing] = useState(false);
  const canvasRef = useRef(null);
  const fileInputRef = useRef(null);
  const logsEndRef = useRef(null);

  useEffect(() => {
    logsEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [logs]);

  const addLog = (message, type = 'info') => {
    const timestamp = new Date().toLocaleTimeString();
    setLogs(prev => [...prev, { message, type, timestamp }]);
  };

  const handleImageUpload = (e) => {
    const file = e.target.files[0];
    if (file) {
      addLog(`> FILE_UPLOAD: ${file.name} [${(file.size / 1024).toFixed(2)} KB]`, 'success');
      const reader = new FileReader();
      reader.onload = (event) => {
        const img = new Image();
        img.onload = () => {
          setImage(img);
          setEncryptedImage(null);
          addLog(`> IMAGE_LOADED: ${img.width}x${img.height} pixels`, 'success');
          addLog(`> TOTAL_PIXELS: ${img.width * img.height} | RGB_CHANNELS: 3`, 'info');
        };
        img.src = event.target.result;
      };
      reader.readAsDataURL(file);
    }
  };

  const generateKeyStream = (length, seed) => {
    const keyStream = [];
    let value = seed;
    for (let i = 0; i < length; i++) {
      value = (value * 1103515245 + 12345) % 2147483648;
      keyStream.push(value % 256);
    }
    return keyStream;
  };

  const encryptImage = () => {
    if (!image || !key) {
      addLog('> ERROR: Missing image or encryption key', 'error');
      return;
    }

    setProcessing(true);
    addLog('> INITIALIZING ENCRYPTION SEQUENCE...', 'warning');
    addLog(`> CIPHER_MODE: ${operation.toUpperCase()}`, 'info');
    
    setTimeout(() => {
      const canvas = canvasRef.current;
      const ctx = canvas.getContext('2d');
      canvas.width = image.width;
      canvas.height = image.height;
      ctx.drawImage(image, 0, 0);

      const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
      const data = imageData.data;
      
      const seed = key.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0);
      addLog(`> KEY_HASH: 0x${seed.toString(16).toUpperCase()}`, 'info');
      
      const keyStream = generateKeyStream(data.length, seed);
      addLog(`> KEYSTREAM_GENERATED: ${keyStream.length} bytes`, 'success');

      let pixelsProcessed = 0;

      for (let i = 0; i < data.length; i += 4) {
        if (operation === 'xor') {
          data[i] ^= keyStream[i % keyStream.length];
          data[i + 1] ^= keyStream[(i + 1) % keyStream.length];
          data[i + 2] ^= keyStream[(i + 2) % keyStream.length];
        } else if (operation === 'swap') {
          if (i + 4 < data.length) {
            [data[i], data[i + 3]] = [data[i + 3], data[i]];
            [data[i + 1], data[i + 4]] = [data[i + 4], data[i + 1]];
          }
        } else if (operation === 'add') {
          data[i] = (data[i] + keyStream[i % keyStream.length]) % 256;
          data[i + 1] = (data[i + 1] + keyStream[(i + 1) % keyStream.length]) % 256;
          data[i + 2] = (data[i + 2] + keyStream[(i + 2) % keyStream.length]) % 256;
        }
        pixelsProcessed++;
      }

      ctx.putImageData(imageData, 0, 0);
      setEncryptedImage(canvas.toDataURL());
      
      addLog(`> PIXELS_ENCRYPTED: ${pixelsProcessed}`, 'success');
      addLog('> ENCRYPTION_COMPLETE: 100%', 'success');
      addLog('> STATUS: LOCKED 🔒', 'warning');
      setProcessing(false);
    }, 500);
  };

  const decryptImage = () => {
    if (!encryptedImage || !key) {
      addLog('> ERROR: No encrypted image or invalid key', 'error');
      return;
    }

    setProcessing(true);
    addLog('> INITIALIZING DECRYPTION SEQUENCE...', 'warning');
    addLog(`> CIPHER_MODE: ${operation.toUpperCase()}`, 'info');

    setTimeout(() => {
      const canvas = canvasRef.current;
      const ctx = canvas.getContext('2d');
      
      const img = new Image();
      img.onload = () => {
        canvas.width = img.width;
        canvas.height = img.height;
        ctx.drawImage(img, 0, 0);

        const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const data = imageData.data;
        
        const seed = key.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0);
        addLog(`> KEY_HASH: 0x${seed.toString(16).toUpperCase()}`, 'info');
        
        const keyStream = generateKeyStream(data.length, seed);
        addLog(`> KEYSTREAM_MATCHED: ${keyStream.length} bytes`, 'success');

        let pixelsProcessed = 0;

        for (let i = 0; i < data.length; i += 4) {
          if (operation === 'xor') {
            data[i] ^= keyStream[i % keyStream.length];
            data[i + 1] ^= keyStream[(i + 1) % keyStream.length];
            data[i + 2] ^= keyStream[(i + 2) % keyStream.length];
          } else if (operation === 'swap') {
            if (i + 4 < data.length) {
              [data[i], data[i + 3]] = [data[i + 3], data[i]];
              [data[i + 1], data[i + 4]] = [data[i + 4], data[i + 1]];
            }
          } else if (operation === 'add') {
            data[i] = (data[i] - keyStream[i % keyStream.length] + 256) % 256;
            data[i + 1] = (data[i + 1] - keyStream[(i + 1) % keyStream.length] + 256) % 256;
            data[i + 2] = (data[i + 2] - keyStream[(i + 2) % keyStream.length] + 256) % 256;
          }
          pixelsProcessed++;
        }

        ctx.putImageData(imageData, 0, 0);
        setEncryptedImage(canvas.toDataURL());
        
        addLog(`> PIXELS_DECRYPTED: ${pixelsProcessed}`, 'success');
        addLog('> DECRYPTION_COMPLETE: 100%', 'success');
        addLog('> STATUS: UNLOCKED 🔓', 'warning');
        setProcessing(false);
      };
      img.src = encryptedImage;
    }, 500);
  };

  const downloadImage = () => {
    if (!encryptedImage) return;
    const link = document.createElement('a');
    link.download = 'encrypted-payload.png';
    link.href = encryptedImage;
    link.click();
    addLog('> PAYLOAD_EXPORTED: encrypted-payload.png', 'success');
  };

  const clearLogs = () => {
    setLogs([]);
    addLog('> SYSTEM_INITIALIZED', 'info');
  };

  return (
    <div className="min-h-screen bg-black p-4 font-mono">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="border-2 border-green-500 bg-black p-4 mb-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Terminal className="w-8 h-8 text-green-500" />
              <div>
                <h1 className="text-2xl font-bold text-green-500">CIPHER_IMG v2.0</h1>
                <p className="text-green-400 text-xs">PIXEL_MANIPULATION_ENGINE // ENCRYPTION_PROTOCOL</p>
              </div>
            </div>
            <div className="flex gap-4 text-xs">
              <div className="text-green-500">
                <Cpu className="w-4 h-4 inline mr-1" />
                CPU: ACTIVE
              </div>
              <div className="text-green-500">
                <Shield className="w-4 h-4 inline mr-1" />
                SECURITY: MAX
              </div>
            </div>
          </div>
        </div>

        <div className="grid lg:grid-cols-3 gap-4">
          {/* Control Panel */}
          <div className="lg:col-span-1 space-y-4">
            <div className="border-2 border-green-500 bg-black p-4">
              <h2 className="text-green-500 text-lg mb-4 flex items-center gap-2">
                <Zap className="w-5 h-5" />
                CONTROL_PANEL
              </h2>
              
              <input
                type="file"
                ref={fileInputRef}
                onChange={handleImageUpload}
                accept="image/*"
                className="hidden"
              />
              
              <button
                onClick={() => fileInputRef.current.click()}
                className="w-full bg-green-900 hover:bg-green-800 text-green-300 border-2 border-green-500 py-2 px-4 mb-4 flex items-center justify-center gap-2 transition"
              >
                <Upload className="w-4 h-4" />
                UPLOAD_TARGET
              </button>

              <div className="space-y-4">
                <div>
                  <label className="block text-green-500 text-xs mb-2">ENCRYPTION_KEY:</label>
                  <input
                    type="password"
                    value={key}
                    onChange={(e) => setKey(e.target.value)}
                    placeholder="Enter passphrase..."
                    className="w-full bg-black border-2 border-green-500 text-green-400 px-3 py-2 text-sm focus:outline-none focus:border-green-300"
                  />
                </div>

                <div>
                  <label className="block text-green-500 text-xs mb-2">CIPHER_MODE:</label>
                  <select
                    value={operation}
                    onChange={(e) => setOperation(e.target.value)}
                    className="w-full bg-black border-2 border-green-500 text-green-400 px-3 py-2 text-sm focus:outline-none"
                  >
                    <option value="xor">XOR_CIPHER</option>
                    <option value="swap">PIXEL_SWAP</option>
                    <option value="add">MOD_ADDITION</option>
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <button
                    onClick={encryptImage}
                    disabled={processing}
                    className="bg-red-900 hover:bg-red-800 text-red-300 border-2 border-red-500 py-2 px-3 flex items-center justify-center gap-2 text-sm disabled:opacity-50"
                  >
                    <Lock className="w-4 h-4" />
                    ENCRYPT
                  </button>
                  <button
                    onClick={decryptImage}
                    disabled={processing}
                    className="bg-blue-900 hover:bg-blue-800 text-blue-300 border-2 border-blue-500 py-2 px-3 flex items-center justify-center gap-2 text-sm disabled:opacity-50"
                  >
                    <Unlock className="w-4 h-4" />
                    DECRYPT
                  </button>
                </div>

                {encryptedImage && (
                  <button
                    onClick={downloadImage}
                    className="w-full bg-green-900 hover:bg-green-800 text-green-300 border-2 border-green-500 py-2 px-3 flex items-center justify-center gap-2 text-sm"
                  >
                    <Download className="w-4 h-4" />
                    EXPORT_PAYLOAD
                  </button>
                )}
              </div>
            </div>

            {/* Stats Panel */}
            <div className="border-2 border-green-500 bg-black p-4">
              <h3 className="text-green-500 text-sm mb-3">SYSTEM_STATS:</h3>
              <div className="space-y-2 text-xs text-green-400">
                <div className="flex justify-between">
                  <span>STATUS:</span>
                  <span className="text-green-300">{processing ? 'PROCESSING...' : 'READY'}</span>
                </div>
                <div className="flex justify-between">
                  <span>MODE:</span>
                  <span className="text-green-300">{operation.toUpperCase()}</span>
                </div>
                <div className="flex justify-between">
                  <span>KEY_SET:</span>
                  <span className="text-green-300">{key ? 'YES' : 'NO'}</span>
                </div>
                <div className="flex justify-between">
                  <span>IMAGE:</span>
                  <span className="text-green-300">{image ? 'LOADED' : 'NONE'}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Main Display */}
          <div className="lg:col-span-2 space-y-4">
            {/* Image Preview */}
            <div className="border-2 border-green-500 bg-black p-4">
              <h2 className="text-green-500 text-lg mb-4">VISUAL_OUTPUT:</h2>
              <div className="bg-gray-900 border border-green-700 p-4 min-h-[300px] flex items-center justify-center">
                {encryptedImage ? (
                  <img src={encryptedImage} alt="Result" className="max-w-full max-h-[400px] border-2 border-green-700" />
                ) : image ? (
                  <img src={image.src} alt="Original" className="max-w-full max-h-[400px] border-2 border-green-700" />
                ) : (
                  <div className="text-center text-green-700">
                    <Terminal className="w-16 h-16 mx-auto mb-2" />
                    <p className="text-sm">NO_IMAGE_LOADED</p>
                  </div>
                )}
              </div>
            </div>

            {/* Terminal Logs */}
            <div className="border-2 border-green-500 bg-black p-4">
              <div className="flex justify-between items-center mb-3">
                <h2 className="text-green-500 text-lg flex items-center gap-2">
                  <Terminal className="w-5 h-5" />
                  SYSTEM_LOG:
                </h2>
                <button 
                  onClick={clearLogs}
                  className="text-xs text-green-600 hover:text-green-400"
                >
                  [CLEAR]
                </button>
              </div>
              <div className="bg-gray-900 border border-green-700 p-3 h-48 overflow-y-auto text-xs">
                {logs.length === 0 && (
                  <div className="text-green-700">
                    <p>&gt; SYSTEM_INITIALIZED</p>
                    <p>&gt; WAITING_FOR_INPUT...</p>
                  </div>
                )}
                {logs.map((log, idx) => (
                  <div 
                    key={idx} 
                    className={`mb-1 ${
                      log.type === 'error' ? 'text-red-400' : 
                      log.type === 'warning' ? 'text-yellow-400' : 
                      log.type === 'success' ? 'text-green-400' : 
                      'text-green-500'
                    }`}
                  >
                    <span className="text-gray-600">[{log.timestamp}]</span> {log.message}
                  </div>
                ))}
                <div ref={logsEndRef} />
              </div>
            </div>
          </div>
        </div>

        <canvas ref={canvasRef} className="hidden" />
      </div>
    </div>
  );
}