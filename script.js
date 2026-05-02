document.addEventListener('DOMContentLoaded', () => {
    const generateBtn = document.getElementById('generateBtn');
    const domainInput = document.getElementById('domainInput');
    const resultsArea = document.getElementById('resultsArea');
    const statusMessage = document.getElementById('statusMessage');
    const urlList = document.getElementById('urlList');
    const downloadBtn = document.getElementById('downloadBtn');

    let extractedUrls = [];

    generateBtn.addEventListener('click', async () => {
        let targetUrl = domainInput.value.trim();
        
        if (!targetUrl) {
            alert('Please enter a valid website URL.');
            return;
        }

        if (!targetUrl.startsWith('http://') && !targetUrl.startsWith('https://')) {
            targetUrl = 'https://' + targetUrl;
        }

        // Reset UI
        extractedUrls = [];
        urlList.innerHTML = '';
        resultsArea.classList.remove('hidden');
        downloadBtn.classList.add('hidden');
        statusMessage.textContent = 'Scanning website... Please wait.';
        generateBtn.disabled = true;

        try {
            // Menggunakan corsproxy.io sebagai alternatif yang lebih tangguh
            const proxyUrl = `https://corsproxy.io/?${encodeURIComponent(targetUrl)}`;
            const response = await fetch(proxyUrl);
            
            if (!response.ok) throw new Error('Network response was not ok');
            
            // corsproxy.io mengembalikan teks HTML mentah langsung
            const htmlContent = await response.text();

            if (!htmlContent) {
                throw new Error('No content retrieved from the website.');
            }

            // Parse HTML and extract links
            const parser = new DOMParser();
            const doc = parser.parseFromString(htmlContent, 'text/html');
            const links = doc.querySelectorAll('a');
            const baseUrl = new URL(targetUrl).origin;
            const uniqueUrls = new Set();

            // Always include the homepage
            uniqueUrls.add(baseUrl + '/');

            links.forEach(link => {
                let href = link.getAttribute('href');
                if (href) {
                    // Remove hash fragments
                    href = href.split('#')[0];
                    
                    try {
                        const parsedUrl = new URL(href, baseUrl);
                        // Only add internal links (same origin)
                        if (parsedUrl.origin === baseUrl && !parsedUrl.pathname.match(/\.(jpg|jpeg|png|gif|pdf|css|js)$/i)) {
                            uniqueUrls.add(parsedUrl.href);
                        }
                    } catch (e) {
                        // Ignore invalid URLs
                    }
                }
            });

            extractedUrls = Array.from(uniqueUrls);

            // Display results
            if (extractedUrls.length > 0) {
                statusMessage.textContent = `Successfully found ${extractedUrls.length} internal URLs.`;
                extractedUrls.forEach(url => {
                    const li = document.createElement('li');
                    li.textContent = url;
                    urlList.appendChild(li);
                });
                downloadBtn.classList.remove('hidden');
            } else {
                statusMessage.textContent = 'No internal links found on this page.';
            }

        } catch (error) {
            console.error('Error fetching URL:', error);
            statusMessage.textContent = 'Error scanning website. The site might be protected by Cloudflare or blocking the proxy.';
        } finally {
            generateBtn.disabled = false;
        }
    });

    downloadBtn.addEventListener('click', () => {
        if (extractedUrls.length === 0) return;

        // Generate XML structure
        let xmlContent = '<?xml version="1.0" encoding="UTF-8"?>\n';
        xmlContent += '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n';
        
        extractedUrls.forEach(url => {
            xmlContent += '  <url>\n';
            xmlContent += `    <loc>${url}</loc>\n`;
            xmlContent += `    <lastmod>${new Date().toISOString().split('T')[0]}</lastmod>\n`;
            xmlContent += '  </url>\n';
        });
        
        xmlContent += '</urlset>';

        // Create and trigger download
        const blob = new Blob([xmlContent], { type: 'application/xml' });
        const downloadUrl = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = downloadUrl;
        a.download = 'sitemap.xml';
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(downloadUrl);
    });
});
