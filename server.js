const http = require('http');
const fs = require('fs');
const url = require('url');
const querystring = require('querystring');


function isValidName(name) {
    name = name.trim();
    
    if (name === '') {
        return false;
    }
    
    if (/^\d+$/.test(name)) {
        return false;
    }
    
    return true;
}

function isValidPassword(password) {
    if (password.length < 10) {
        return false;
    }
    
    if (!/[a-zA-Z]/.test(password)) {
        return false;
    }
    
    if (!/\d/.test(password)) {
        return false;
    }
    
    return true;
}

function isValidID(id) {
    if (id.includes('.')) {
        return false;
    }
    
    if (!/^[\d-]+$/.test(id)) {
        return false;
    }
    
    const digitsOnly = id.replace(/-/g, '');
    
    if (digitsOnly.length !== 12) {
        return false;
    }
    
    if (!/^\d+$/.test(digitsOnly)) {
        return false;
    }
    
    return true;
}

function maskPassword(password) {
    return '*'.repeat(password.length);
}

function cleanID(id) {
    return id.replace(/-/g, '');
}


const server = http.createServer((req, res) => {
    const parsedUrl = url.parse(req.url);
    
    if (req.method === 'GET' && parsedUrl.pathname === '/') {
        fs.readFile('./protectaccess.html', 'utf8', (err, data) => {
            if (err) {
                res.writeHead(500, { 'Content-Type': 'text/plain' });
                res.end('Error loading form');
                return;
            }
            res.writeHead(200, { 'Content-Type': 'text/html' });
            res.end(data);
        });
    }
    
    else if (req.method === 'POST' && parsedUrl.pathname === '/protectaccess') {
        let body = '';
        
        req.on('data', chunk => {
            body += chunk.toString();
        });
        
        req.on('end', () => {
            const formData = querystring.parse(body);
            
            const name = formData.name || '';
            const password = formData.pw || '';
            const idNumber = formData.IDnumber || '';
            
            const nameValid = isValidName(name);
            const passwordValid = isValidPassword(password);
            const idValid = isValidID(idNumber);
            
            const allValid = nameValid && passwordValid && idValid;
            
            let statusMessage = '';
            let statusColor = '';
            
            if (allValid) {
                statusMessage = 'Successful';
                statusColor = 'green';
            } else {
                statusMessage = 'Access Denied Invalid Data';
                statusColor = 'red';
            }
            
            const maskedPassword = maskPassword(password);
            const cleanedId = idValid ? cleanID(idNumber) : idNumber;
            
            const resultLine = `${name}, ${maskedPassword}, ${cleanedId}, ${statusMessage}\n`;
            
            // FIXED: Write first, then read (nested callbacks)
            fs.appendFile('./accessresults.txt', resultLine, (writeErr) => {
                if (writeErr) console.log('Error saving to file:', writeErr);
                
                // Now read the file after writing is complete
                fs.readFile('./accessresults.txt', 'utf8', (readErr, history) => {
                    let historyContent = '';
                    if (readErr && readErr.code === 'ENOENT') {
                        historyContent = 'No previous submissions yet.';
                    } else if (readErr) {
                        historyContent = 'Error reading history.';
                    } else {
                        historyContent = history;
                    }
                    
                    res.writeHead(200, { 'Content-Type': 'text/html' });
                    res.end(`
<!DOCTYPE html>
<html>
<head>
    <title>Validation Result</title>
    <style>
        body {
            font-family: Arial, sans-serif;
            margin: 50px;
            background: #f0f0f0;
        }
        .container {
            max-width: 600px;
            margin: auto;
            background: white;
            padding: 30px;
            border-radius: 10px;
            box-shadow: 0 0 10px rgba(0,0,0,0.1);
        }
        h1 {
            text-align: center;
            padding: 20px;
            border-radius: 5px;
        }
        .success {
            background: #d4edda;
            color: #155724;
        }
        .error {
            background: #f8d7da;
            color: #721c24;
        }
        .details {
            background: #e9ecef;
            padding: 15px;
            border-radius: 5px;
            margin: 20px 0;
            font-family: monospace;
            font-size: 16px;
        }
        pre {
            background: #f4f4f4;
            padding: 10px;
            overflow-x: auto;
            font-size: 12px;
            white-space: pre-wrap;
            word-wrap: break-word;
        }
        .back-link {
            display: inline-block;
            margin-top: 20px;
            padding: 10px 20px;
            background: #007bff;
            color: white;
            text-decoration: none;
            border-radius: 5px;
        }
        .back-link:hover {
            background: #0056b3;
        }
        hr {
            margin: 20px 0;
        }
    </style>
</head>
<body>
    <div class="container">
        <h1 class="${allValid ? 'success' : 'error'}" style="color: ${statusColor};">
            ${statusMessage}
        </h1>
        
        <div class="details">
            <strong>Submitted Details:</strong><br><br>
            ${name}, ${maskedPassword}, ${cleanedId}
        </div>
        
        <hr>
        
        <h3>Previous Submissions (from accessresults.txt)</h3>
        <pre>${historyContent}</pre>
        
        <a href="/" class="back-link">Back to Registration Form</a>
    </div>
</body>
</html>
                    `);
                });
            });
        });
    }
    
    else {
        res.writeHead(404, { 'Content-Type': 'text/plain' });
        res.end('Page not found. Go to http://localhost:3000/');
    }
});

const PORT = 3000;
server.listen(PORT, () => {
    console.log('Server is running!');
    console.log('Open your browser and go to: http://localhost:3000/');
    console.log('Press Ctrl+C to stop the server');
});