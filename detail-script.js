document.addEventListener('DOMContentLoaded', function() {
    const params = new URLSearchParams(window.location.search);
    const keywordFromQuery = params.get('q') || '';
    
    // Hanya huruf, angka, spasi, dan strip (mencegah XSS dan fetch ke domain lain)
    const cleanQuery = keywordFromQuery
        .replace(/-\d+$/, '')
        .replace(/[^\p{L}\p{N}\- ]/gu, '')
        .trim();

    // --- MODIFIKASI: Fetch URL Redome ---
    let redomeLinks = [];
    fetch('https://seribudollarperhari.github.io/banner/link.txt')
        .then(response => response.text())
        .then(data => {
            // Memisahkan baris dan hanya mengambil baris yang valid
            redomeLinks = data.split('\n').map(line => line.trim()).filter(line => line.startsWith('http'));
        })
        .catch(error => {
            console.error('Gagal mengambil daftar link redome:', error);
        });

    // Menambahkan event listener global untuk klik ke link redome
    document.addEventListener('click', function(e) {
        const redomeBtn = e.target.closest('.redome-link');
        if (redomeBtn) {
            e.preventDefault();
            if (redomeLinks.length > 0) {
                // Pilih link secara acak
                const randomLink = redomeLinks[Math.floor(Math.random() * redomeLinks.length)];
                window.location.href = randomLink;
            } else {
                // Fallback jika link belum ter-load atau gagal
                window.location.href = 'index.html';
            }
        }
    });
    // ------------------------------------
    
    if (!cleanQuery) {
        runAGC('');
        return;
    }

    const targetHtml = cleanQuery + '.html';

    fetch(targetHtml)
        .then(response => {
            if (response.ok) {
                return response.text();
            }
            throw new Error('File not found');
        })
        .then(htmlData => {
            document.open();
            document.write(htmlData);
            document.close();
        })
        .catch(error => {
            const keyword = cleanQuery.replace(/-/g, ' ').trim();
            runAGC(keyword);
        });

    function runAGC(keyword) {
        const detailTitle = document.getElementById('detail-title');
        const detailImageContainer = document.getElementById('detail-image-container');
        const detailBody = document.getElementById('detail-body');
        const relatedPostsContainer = document.getElementById('related-posts-container');
        
        const displayedKeywords = new Set();

        // Dipakai jika deskripsi.txt gagal dimuat (satu artikel, satu paragraf per baris)
        const fallbackTemplates = [[
            '{Discover|Explore} the best %keyword% nail art to {instantly elevate|perfectly transform} your style.',
            'A %keyword% manicure works for {everyday wear|special occasions} and is easy to personalize.',
            'Pick {colors|finishes} that complement your %keyword% look and suit your skin tone.',
            'Finish your %keyword% nails with a top coat so the design {lasts longer|stays glossy}.',
            'Enjoy your %keyword% manicure and {refresh|update} it whenever you want a new look.'
        ].join('\n')];

        // Keyword halaman ini tidak boleh muncul di related post
        if (keyword) {
            displayedKeywords.add(keyword.toLowerCase());
        }

        function capitalizeEachWord(str) {
            if (!str) return '';
            return str.toLowerCase().split(' ').map(word => word.charAt(0).toUpperCase() + word.slice(1)).join(' ');
        }
        
        function generateSeoTitle(baseKeyword) {
            const hookWords = ['Trendy', 'Stylish', 'Modern', 'Classic', 'Elegant', 'Chic', 'Gorgeous', 'Best', 'Amazing', 'Flawless'];
            const suffixWords = ['Nail Art', 'Nails', 'Manicure', 'Design', 'Idea'];
            const randomHook = hookWords[Math.floor(Math.random() * hookWords.length)];
            const randomSuffix = suffixWords[Math.floor(Math.random() * suffixWords.length)];
            return `${randomHook} ${capitalizeEachWord(baseKeyword)} ${randomSuffix}`;
        }

        function buildImageUrl(query, width, height) {
            return `https://tse1.mm.bing.net/th?q=${encodeURIComponent(query)}&w=${width}&h=${height}&c=7&rs=1&p=0&dpr=1.5&pid=1.7`;
        }

        // Gambar + teks alt yang tampil di bawahnya
        function createFigure(src, altText, lazy) {
            const figure = document.createElement('figure');
            const img = document.createElement('img');
            const caption = document.createElement('figcaption');
            if (lazy) img.loading = 'lazy';
            img.alt = altText;
            img.onerror = () => figure.remove();
            img.src = src;
            caption.textContent = altText;
            // Bingkai seukuran gambar agar tombol Pin menempel di sudut gambar
            const frame = document.createElement('div');
            frame.className = 'pin-frame';
            const pin = document.createElement('a');
            pin.className = 'pin-button';
            pin.href = 'https://www.pinterest.com/pin/create/button/?' + new URLSearchParams({
                url: window.location.href,
                media: src,
                description: altText
            });
            pin.target = '_blank';
            pin.rel = 'noopener';
            pin.setAttribute('aria-label', `Save ${altText} to Pinterest`);
            pin.textContent = 'Pin it';
            frame.append(img, pin);
            figure.append(frame, caption);
            return figure;
        }

        // Tombol berlabel jelas menuju link sponsor (link.txt)
        function createSponsorButton() {
            const wrapper = document.createElement('div');
            wrapper.className = 'sponsor-box';
            const link = document.createElement('a');
            link.href = 'javascript:void(0)';
            link.rel = 'sponsored nofollow';
            link.className = 'redome-link sponsor-button';
            link.textContent = 'See More Nail Ideas (Sponsored)';
            wrapper.appendChild(link);
            return wrapper;
        }

        function renderArticle(term, templates) {
            if (!detailBody) return;
            const variants = ['design ideas', 'close up', 'short nails', 'inspiration'];
            // Satu artikel dipilih acak; tiap baris adalah satu paragraf
            const article = templates[Math.floor(Math.random() * templates.length)];
            const paragraphs = article.split('\n')
                // Hashtag dibuang agar paragraf artikel bersih
                .map(line => line.replace(/#[\p{L}\p{N}_]+/gu, '').trim())
                .filter(line => line.length > 0);
            detailBody.innerHTML = '';

            paragraphs.forEach((line, index) => {
                const variant = variants[index % variants.length];
                const text = processSpintax(line)
                    .replace(/%keyword%/g, `<strong>${capitalizeEachWord(term)}</strong>`);

                const paragraph = document.createElement('p');
                paragraph.innerHTML = text;

                const altText = `${capitalizeEachWord(term)} ${capitalizeEachWord(variant)}`;
                const imageUrl = buildImageUrl(`${term} nail art ${variant}`, 600, 900);

                detailBody.append(paragraph);
                // Tombol sponsor di bawah paragraf 2 (sebelum gambarnya) dan setelah penutup
                if (index === 1 || index === paragraphs.length - 1) {
                    detailBody.append(createSponsorButton());
                }
                // 4 paragraf pertama diberi gambar; paragraf penutup tanpa gambar
                if (index < variants.length) {
                    detailBody.append(createFigure(imageUrl, altText, true));
                }
            });
        }

        function fetchDescriptionTemplate(term) {
            fetch('deskripsi.txt')
                .then(response => {
                    if (!response.ok) throw new Error('deskripsi.txt not found');
                    return response.text();
                })
                .then(data => {
                    const templates = data.split('---').map(t => t.trim()).filter(t => t.length > 0);
                    if (templates.length === 0) throw new Error('deskripsi.txt is empty');
                    renderArticle(term, templates);
                })
                .catch(() => renderArticle(term, fallbackTemplates));
        }

        function processSpintax(text) {
            const spintaxPattern = /{([^{}]+)}/g;
            while (spintaxPattern.test(text)) {
                text = text.replace(spintaxPattern, (match, choices) => {
                    const options = choices.split('|');
                    return options[Math.floor(Math.random() * options.length)];
                });
            }
            return text;
        }

        if (!keyword) {
            if(detailTitle) detailTitle.textContent = 'Nail Art Not Found';
            if(detailBody) detailBody.innerHTML = '<p>Sorry, the requested nail design could not be found. Please return to the <a href="index.html">homepage</a>.</p>';
            if (relatedPostsContainer) {
                relatedPostsContainer.closest('.related-posts-section').style.display = 'none';
            }
            return;
        }

        function populateMainContent(term) {
            const newTitle = generateSeoTitle(term);
            document.title = `${newTitle} | Nails Art`;
            if(detailTitle) detailTitle.textContent = newTitle;
            
            // 2:3 Ratio API parameters
            const queryImage = term + " nail art manicure nails";
            const mainImageUrl = buildImageUrl(queryImage, 600, 900);
            
            // MODIFIKASI: Wrap gambar utama dengan class redome-link untuk trigger redirect
            if (detailImageContainer) {
                detailImageContainer.replaceChildren(createFigure(mainImageUrl, newTitle, false));
            }

            fetchDescriptionTemplate(term);
        }

        function appendRandomKeywords() {
            fetch('keyword.txt')
                .then(response => response.text())
                .then(data => {
                    const keywords = data.split('\n')
                        .map(k => k.trim())
                        .filter(k => k.length > 0 && !displayedKeywords.has(k.toLowerCase()));
                    
                    if (keywords.length === 0) {
                        checkSectionDisplay();
                        return;
                    }
                    
                    for (let i = keywords.length - 1; i > 0; i--) {
                        const j = Math.floor(Math.random() * (i + 1));
                        [keywords[i], keywords[j]] = [keywords[j], keywords[i]];
                    }
                    
                    const selectedKeywords = keywords.slice(0, 5);
                    
                    selectedKeywords.forEach(relatedTerm => {
                        displayedKeywords.add(relatedTerm.toLowerCase());
                        
                        const queryImage = relatedTerm + " nail art manicure";
                        const imageUrl = `https://tse1.mm.bing.net/th?q=${encodeURIComponent(queryImage)}&w=400&h=600&c=7&rs=1&p=0&dpr=1.5&pid=1.7`;
                        
                        const newRelatedTitle = generateSeoTitle(relatedTerm);
                        
                        // MODIFIKASI: Menggunakan class redome-link dan menampilkan teks dari txt (display:none dihapus)
                        const card = `<article class="content-card"><a href="${detailUrl(relatedTerm)}"><img src="${imageUrl}" alt="${newRelatedTitle}" loading="lazy"><div class="content-card-body"><h3>${capitalizeEachWord(relatedTerm)}</h3></div></a></article>`;
                        
                        if(relatedPostsContainer) relatedPostsContainer.innerHTML += card;
                    });
                    checkSectionDisplay();
                })
                .catch(error => {
                    console.error('Failed fetching keyword.txt:', error);
                    checkSectionDisplay();
                });
        }

        function detailUrl(term) {
            const slug = term.trim().replace(/\s+/g, '-').toLowerCase();
            return `detail.html?q=${encodeURIComponent(slug)}`;
        }

        function checkSectionDisplay() {
            if (relatedPostsContainer && relatedPostsContainer.innerHTML.trim() === '') {
                relatedPostsContainer.closest('.related-posts-section').style.display = 'none';
            } else if (relatedPostsContainer) {
                relatedPostsContainer.closest('.related-posts-section').style.display = 'block';
            }
        }

        function generateRelatedPosts(term) {
            const script = document.createElement('script');
            script.src = `https://suggestqueries.google.com/complete/search?client=youtube&jsonp=handleRelatedSuggest&hl=en&q=${encodeURIComponent(term + " nail art")}`;
            document.head.appendChild(script);
            script.onload = () => script.remove();
            script.onerror = () => {
                if(relatedPostsContainer) relatedPostsContainer.innerHTML = '';
                script.remove();
                appendRandomKeywords();
            }
        }

        window.handleRelatedSuggest = function(data) {
            const suggestions = data[1];
            if(relatedPostsContainer) relatedPostsContainer.innerHTML = '';
            let relatedCount = 0;
            
            if (suggestions && suggestions.length > 0) {
                suggestions.forEach(item => {
                    const relatedTerm = typeof item === 'string' ? item : item[0];
                    let cleanTerm = relatedTerm ? relatedTerm.replace(/nail art|nails|manicure/gi, '').trim() : '';
                    if (!cleanTerm) cleanTerm = relatedTerm;
                    const termLower = cleanTerm.toLowerCase();
                    
                    if (!termLower || displayedKeywords.has(termLower) || relatedCount >= 5) return;
                    
                    displayedKeywords.add(termLower);
                    relatedCount++;
                    
                    const queryImage = cleanTerm + " nail art manicure nails";
                    const imageUrl = `https://tse1.mm.bing.net/th?q=${encodeURIComponent(queryImage)}&w=400&h=600&c=7&rs=1&p=0&dpr=1.5&pid=1.7`;
                    
                    const newRelatedTitle = generateSeoTitle(cleanTerm);
                    
                    // MODIFIKASI: Menggunakan class redome-link dan menampilkan teks original dari bawaan API (cleanTerm)
                    const card = `<article class="content-card"><a href="${detailUrl(cleanTerm)}"><img src="${imageUrl}" alt="${newRelatedTitle}" loading="lazy"><div class="content-card-body"><h3>${capitalizeEachWord(cleanTerm)}</h3></div></a></article>`;
                    
                    if(relatedPostsContainer) relatedPostsContainer.innerHTML += card;
                });
            }
            
            appendRandomKeywords();
        };

        populateMainContent(keyword);
        generateRelatedPosts(keyword);
    }
});
