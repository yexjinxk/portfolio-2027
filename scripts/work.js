// 이전 디자인 포트폴리오 PDF 경로 (예: 'files/portfolio.pdf')
// 비워두면 모달에 imgs/pf04/web design.png 를 표시
var portfolioPdfUrl = '';

var pdfjsSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js';
var pdfjsWorkerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';

// 상세 모달: 썸네일(1.png) 폴더의 2번 ~ detailLast 번 이미지를 이어 붙임
// .png 가 없으면 .gif, 둘 다 없으면 그 번호는 건너뜀 — 40번보다 큰 번호가 생기면 detailLast 를 늘릴 것
var detailFirst = 2;
var detailLast = 40;
var detailExts = ['png', 'gif'];

// 미리보기 속도: 1초에 썸네일 너비의 몇 배만큼 흐를지
var previewSpeed = 0.5;

// 웹용 이미지 목록 (scripts/work-images.js — tools/build_web_images.py 가 생성). 없으면 원본을 번호로 찾아 표시
var webImages = window.workImages || { folders: {}, sizes: {}, pdf: [] };

// 이미지 목록을 읽는 순서대로 불러옴 — 첫 장은 우선순위 높게, 이후는 동시에 2장씩.
// 화면(스크롤 영역)에 가까워진 이미지는 순서를 건너뛰어 바로 요청
function OrderedLoader(imgs, root) {
    this.imgs = imgs;
    this.next = 0;
    this.active = true;
    var self = this;
    this.onSettle = function() { self.pump(); };
    if (root && window.IntersectionObserver) {
        this.io = new IntersectionObserver(function(entries) {
            $.each(entries, function(i, entry) {
                if (entry.isIntersecting) self.load(entry.target);
            });
        }, { root: root, rootMargin: '100% 0px' });
        $.each(imgs, function(i, img) { self.io.observe(img); });
    }
}
OrderedLoader.prototype.load = function(img, high) {
    if (!this.active || img.getAttribute('src')) return;
    if (high && 'fetchPriority' in img) img.fetchPriority = 'high';
    img.addEventListener('load', this.onSettle, { once: true });
    img.addEventListener('error', this.onSettle, { once: true });
    img.setAttribute('src', img.getAttribute('data-src'));
    if (this.io) this.io.unobserve(img);
};
OrderedLoader.prototype.pump = function() {
    if (!this.active) return;
    var loading = 0;
    $.each(this.imgs, function(i, img) {
        if (img.getAttribute('src') && !img.complete) loading++;
    });
    while (loading < 2 && this.next < this.imgs.length) {
        var img = this.imgs[this.next++];
        if (img.getAttribute('src')) continue;
        this.load(img);
        loading++;
    }
};
OrderedLoader.prototype.start = function() {
    var first = this.imgs[0];
    if (!first) return;
    this.load(first, true);
    // 첫 장이 대역폭을 혼자 쓰도록, 첫 장을 받은 뒤 나머지를 시작
    if (first.complete) this.pump();
    else first.addEventListener('load', this.onSettle, { once: true });
};
OrderedLoader.prototype.stop = function() {
    this.active = false;
    if (this.io) this.io.disconnect();
};

// 크기를 아는 이미지 — width/height 로 자리를 먼저 잡아 불러오는 동안 화면이 밀리지 않게
function placeholderImg(src, w, h, alt) {
    var img = document.createElement('img');
    img.alt = alt || '';
    img.decoding = 'async';
    if (w && h) {
        img.width = w;
        img.height = h;
    }
    img.setAttribute('data-src', encodeURI(src));
    return img;
}

$(document).ready(function() {
    var $category = $('#work .work_category button');
    var $thumbGrid = $('#work .work_thumb, #work .work_web');

    $category.on('click', function() {
        var category = $(this).data('category');
        $category.removeClass('active').attr('aria-pressed', 'false');
        $(this).addClass('active').attr('aria-pressed', 'true');
        stopPreview();
        $thumbGrid.each(function() {
            $(this).prop('hidden', $(this).data('category') !== category);
        });
    });

    /* 이전 디자인 포트폴리오 PDF 모달 */
    var $openBtn = $('#work .btn_pdf');
    var $modal = $('#portfolio_pdf_modal .modal-backdrop.components');
    var $viewer = $modal.find('.pdf_viewer');
    var $closeBtn = $modal.find('.btn-close');
    var pdfState = '';
    var scrollY = 0;

    function showMessage(text, linkUrl) {
        var $msg = $('<p class="pdf_message"></p>').text(text);
        if (linkUrl) {
            $msg.append($('<a target="_blank" rel="noopener noreferrer">PDF 새 탭에서 열기 ↗</a>').attr('href', linkUrl));
        }
        $viewer.empty().append($msg);
    }

    function renderPage(pdf, num, width, ratio) {
        return pdf.getPage(num).then(function(page) {
            var scale = width / page.getViewport({ scale: 1 }).width;
            var viewport = page.getViewport({ scale: scale * ratio });
            var canvas = document.createElement('canvas');
            canvas.width = viewport.width;
            canvas.height = viewport.height;
            canvas.setAttribute('role', 'img');
            canvas.setAttribute('aria-label', '포트폴리오 ' + num + '페이지');
            $viewer.append(canvas);
            return page.render({ canvasContext: canvas.getContext('2d'), viewport: viewport }).promise;
        });
    }

    function loadPdf() {
        var url = $.trim(portfolioPdfUrl);
        if (!url) return; // PDF 가 없으면 마크업의 대체 이미지를 그대로 사용
        if (pdfState) return;

        pdfState = 'loading';
        showMessage('포트폴리오 PDF를 불러오는 중입니다.');

        $.ajax({ url: pdfjsSrc, dataType: 'script', cache: true })
            .then(function() {
                pdfjsLib.GlobalWorkerOptions.workerSrc = pdfjsWorkerSrc;
                return pdfjsLib.getDocument(url).promise;
            })
            .then(function(pdf) {
                var width = $viewer.width();
                var ratio = Math.min(window.devicePixelRatio || 1, 2);
                var chain = Promise.resolve();
                $viewer.empty();
                for (var i = 1; i <= pdf.numPages; i++) {
                    chain = chain.then(renderPage.bind(null, pdf, i, width, ratio));
                }
                return chain;
            })
            .then(function() {
                pdfState = 'done';
            })
            .catch(function() {
                pdfState = ''; // 다음에 열 때 다시 시도
                showMessage('포트폴리오 PDF를 불러오지 못했습니다.', url);
            });
    }

    // PDF 가 없을 때 보여 줄 이미지: 세로로 나눈 웹용 조각(첫 조각부터 차례로), 없으면 원본 한 장
    var pdfLoader = null;
    function pdfImages() {
        if ($.trim(portfolioPdfUrl)) return null;
        if (!pdfLoader) {
            var list = webImages.pdf.length ? webImages.pdf : [['imgs/pf04/web design.png', 1920, 16912]];
            var imgs = $.map(list, function(t, i) {
                return placeholderImg(t[0], t[1], t[2], '이전 디자인 포트폴리오' + (list.length > 1 ? ' ' + (i + 1) + '/' + list.length : ''));
            });
            $viewer.empty().append(imgs);
            pdfLoader = new OrderedLoader(imgs, $viewer[0]);
        }
        return pdfLoader;
    }
    // 버튼에 포인터·포커스가 오면 첫 조각만 미리 요청 (누르기 전 수백 ms 를 활용)
    $openBtn.one('pointerenter focus touchstart', function() {
        var loader = pdfImages();
        if (loader) loader.load(loader.imgs[0], true);
    });

    var $pdfOpener = $openBtn.first();

    function openModal() {
        $pdfOpener = $(this).is('.btn_pdf') ? $(this) : $openBtn.first();
        scrollY = window.pageYOffset;
        $modal.show();
        var loader = pdfImages();
        if (loader) loader.start();
        else loadPdf();
        $closeBtn[0].focus({ preventScroll: true });
    }

    function closeModal() {
        $modal.fadeOut(250);
        window.scrollTo(0, scrollY);
        $pdfOpener[0].focus({ preventScroll: true });
    }

    $openBtn.on('click', openModal);
    $closeBtn.on('click', closeModal);

    // 딤드 배경 클릭으로 닫기 — 누른 곳과 뗀 곳이 모두 딤드일 때만
    // (PDF 스크롤바를 끌다 바깥에서 놓았을 때 닫히지 않도록)
    var pdfDownOnDim = false;
    function isPdfDim(target) {
        return !$(target).closest('#portfolio_pdf_modal .contents, #portfolio_pdf_modal .btn-close').length;
    }
    $modal.on('pointerdown', function(e) {
        pdfDownOnDim = isPdfDim(e.target);
    });
    $modal.on('click', function(e) {
        if (pdfDownOnDim && isPdfDim(e.target)) closeModal();
        pdfDownOnDim = false;
    });

    $(document).on('keydown', function(e) {
        if (e.key === 'Escape' && $modal.is(':visible')) closeModal();
    });

    // 모달이 열린 동안 PDF 영역 밖의 휠·터치 스크롤이 뒤 페이지로 전달되지 않도록
    $modal.on('wheel touchmove', function(e) {
        if (!$(e.target).closest('.pdf_viewer').length) e.preventDefault();
    });
    /* 상세 모달 — Esc 로는 닫히지 않음 */
    var $thumbBtn = $('#work .thumb_btn');
    var $detail = $('#product_detail_modal .modal-backdrop.components');
    var $detailScroll = $detail.find('.detail_scroll');
    var $detailClose = $detail.find('.btn-close');
    var detailFolder = '';
    var $detailOpener = $();
    var detailScrollY = 0;

    function detailImage(folder, num, extIndex, done) {
        var $img = $('<img alt="">');
        $img.on('load', done);
        $img.on('error', function() {
            if (extIndex + 1 < detailExts.length) {
                $img.replaceWith(detailImage(folder, num, extIndex + 1, done));
            } else {
                $img.remove();
                done();
            }
        });
        $img.attr('src', encodeURI(folder + '/' + num + '.' + detailExts[extIndex]));
        return $img;
    }

    // 웹용 목록에 있는 폴더: 정확한 파일만 크기와 함께 만들고(불러오기는 OrderedLoader), 없는 번호를 요청하지 않음
    // forPreview: 썸네일 호버용 — 움직이는 이미지는 첫 프레임(f[4])을 먼저 보이고 축소본(f[3])은 받은 뒤 교체.
    // 정지 이미지는 모달과 같은 파일이라 캐시를 함께 씀
    function detailImages(folder, forPreview) {
        var info = webImages.folders[folder];
        if (!info) return null;
        var list = info.files.length ? info.files : [info.thumb]; // 2번 이후가 없는 폴더는 1번을 표시
        return $.map(list, function(f) {
            var img = placeholderImg(folder + '/' + (forPreview && f[4] ? f[4] : f[0]), f[1], f[2]);
            if (forPreview && f[3]) img.setAttribute('data-anim', encodeURI(folder + '/' + f[3]));
            return img;
        });
    }
    var detailLoader = null;

    // 웹용 목록이 없는 폴더(원본 경로): 번호를 차례로 시도. 모든 번호의 확인이 끝나면 resolve
    function fillDetailList($box, folder) {
        var total = detailLast - detailFirst + 1;
        var settled = 0;
        $box.empty();
        return new Promise(function(resolve) {
            function done() {
                settled++;
                if (settled !== total) return;
                // 2번 이후 이미지가 없는 폴더는 빈 모달 대신 1.png 를 표시
                if (!$box.children('img').length) {
                    $box.append($('<img alt="">').attr('src', encodeURI(folder + '/1.png')));
                }
                resolve();
            }
            for (var i = detailFirst; i <= detailLast; i++) {
                $box.append(detailImage(folder, i, 0, done));
            }
        });
    }

    // Website 카드용: '#' 으로 시작하는 항목은 섹션 제목, 없는 파일은 건너뜀
    function fillImageList($box, items) {
        $box.empty();
        $.each(items, function(i, item) {
            if (item.charAt(0) === '#') {
                $box.append($('<p class="detail_heading"></p>').text($.trim(item.slice(1)).toUpperCase()));
                return;
            }
            var size = webImages.sizes[item] || [];
            var $img = $('<img alt="" decoding="async">').on('error', function() { $(this).remove(); });
            if (size[0]) $img.attr({ width: size[0], height: size[1] });
            if (/_mo\.[a-z]+$/i.test(item)) $img.addClass('is_mobile'); // Main_page_mo 는 폰 너비로 표시
            $box.append($img.attr('src', encodeURI(item)));
        });
    }

    function openDetail() {
        var images = $.trim($(this).attr('data-images') || '');
        var folder = images || $(this).data('folder');
        $detailOpener = $(this);
        detailScrollY = window.pageYOffset;
        if (folder !== detailFolder) {
            detailFolder = folder;
            if (detailLoader) detailLoader.stop();
            detailLoader = null;
            var listed = images ? null : detailImages(folder);
            if (images) fillImageList($detailScroll, images.split(/\s*,\s*/));
            else if (listed) {
                $detailScroll.empty().append(listed);
                detailLoader = new OrderedLoader(listed, $detailScroll[0]);
            }
            else fillDetailList($detailScroll, folder);
        }
        $detail.toggleClass('is_web', !!images);
        stopPreview();
        $detail.attr('aria-label', $(this).children('img').attr('alt') + ' 상세페이지');
        $detail.show();
        $detailScroll.scrollTop(0);
        if (detailLoader) detailLoader.start();
        $detailClose[0].focus({ preventScroll: true });
    }

    function closeDetail() {
        $detail.fadeOut(250);
        window.scrollTo(0, detailScrollY);
        if ($detailOpener.length) $detailOpener[0].focus({ preventScroll: true });
    }

    $thumbBtn.on('click', openDetail);
    $('#work button.web_btn').on('click', openDetail); // a.web_btn 은 프로젝트 페이지를 새 탭으로 여는 링크
    $detailClose.on('click', closeDetail);

    // 딤드 배경 클릭으로 닫기
    $detail.on('click', function(e) {
        if (!$(e.target).closest('#product_detail_modal .contents, #product_detail_modal .btn-close').length) closeDetail();
    });

    // 상세 이미지 영역 밖의 휠·터치 스크롤이 뒤 페이지로 전달되지 않도록
    $detail.on('wheel touchmove', function(e) {
        if (!$(e.target).closest('.detail_scroll').length) e.preventDefault();
    });

    /* Visual 확대 모달 */
    var $visualBtn = $('#work .visual_btn');
    var $visual = $('#visual_modal .modal-backdrop.components');
    var $visualView = $visual.find('.visual_view');
    var $visualClose = $visual.find('.btn-close');
    var $visualOpener = $();
    var visualScrollY = 0;
    var visualMargin = 16; // 화면 가장자리 여백 (CSS 의 calc(100vw - 32px) 과 같은 기준)
    var visualGap = 8; // CSS .visual_view gap 과 동일
    var scrollKeys = ['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End', ' '];

    // 여러 장(data-full)을 원본 비율로, 전체가 화면 안에 들어오도록 크기 계산
    function fitVisual() {
        var $imgs = $visualView.children('img');
        if ($imgs.length < 2) return;
        var ratios = [];
        for (var i = 0; i < $imgs.length; i++) {
            if (!$imgs[i].naturalWidth) return; // 불러오는 중이면 load 이벤트에서 다시 호출
            ratios.push($imgs[i].naturalWidth / $imgs[i].naturalHeight);
        }
        var availW = document.documentElement.clientWidth - visualMargin * 2; // 스크롤바 제외
        var availH = document.documentElement.clientHeight - visualMargin * 2;
        var gaps = visualGap * (ratios.length - 1);
        var sumR = 0, sumInvR = 0;
        $.each(ratios, function(i, r) { sumR += r; sumInvR += 1 / r; });
        var rowH = Math.min(availH, (availW - gaps) / sumR);
        var colW = Math.min(availW, (availH - gaps) / sumInvR);
        // 데스크톱은 항상 가로 배치, 그보다 좁으면 이미지가 더 크게 보이는 배치
        var column = !window.matchMedia("(min-width:1024px)").matches && colW * colW * sumInvR > rowH * rowH * sumR;
        $visualView.toggleClass('is_column', column);
        $imgs.each(function(i) {
            var w = column ? colW : rowH * ratios[i];
            $(this).css({ width: Math.floor(w) + 'px', height: Math.floor(w / ratios[i]) + 'px' });
        });
        $visualView.addClass('is_fit');
    }

    function openVisual() {
        var $thumb = $(this).children('img');
        var full = $.trim($(this).attr('data-full') || '');
        var srcs = full ? full.split(/\s*,\s*/) : [$thumb.attr('src')];
        var multi = srcs.length > 1;
        $visualOpener = $(this);
        visualScrollY = window.pageYOffset;
        $visualView.empty().removeClass('is_fit is_column').toggleClass('is_multi', multi);
        $.each(srcs, function(i, src) {
            var $img = $('<img class="visual_full">').attr('alt', $thumb.attr('alt') + (multi ? ' (' + (i + 1) + '/' + srcs.length + ')' : ''));
            if (multi) $img.on('load', fitVisual);
            $visualView.append($img.attr('src', src));
        });
        $visual.show();
        fitVisual(); // 캐시된 이미지는 load 가 오지 않을 수 있어 바로 맞춤
        $visualClose[0].focus({ preventScroll: true });
    }

    $(window).on('resize', function() {
        if ($visual.is(':visible')) fitVisual();
    });

    function closeVisual() {
        $visual.fadeOut(250);
        window.scrollTo(0, visualScrollY);
        if ($visualOpener.length) $visualOpener[0].focus({ preventScroll: true });
    }

    $visualBtn.on('click', openVisual);
    $visualClose.on('click', closeVisual);

    $visual.on('click', function(e) {
        if (!$(e.target).closest('.visual_full, .btn-close').length) closeVisual();
    });

    // 모달이 열린 동안 모달 안·뒤 페이지 모두 스크롤 막음 (휠·터치·키보드)
    $visual.on('wheel touchmove', function(e) {
        e.preventDefault();
    });
    $(document).on('keydown', function(e) {
        if ($visual.is(':visible') && scrollKeys.indexOf(e.key) !== -1 && !(e.key === ' ' && $(e.target).is('button'))) e.preventDefault(); // X 버튼의 스페이스 입력은 허용
    });

    /* 썸네일 미리보기 — 상세 이미지 목록이 썸네일 안에서 위로 흐름. 이미지는 처음 호버한 카드만 불러옴 */
    var previewReduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    // 호버 스크롤은 데스크톱 + 마우스에서만 — 터치에서는 정지 상태로 두고 탭 한 번에 모달을 연다
    var hoverQuery = window.matchMedia ? window.matchMedia('(min-width:1024px) and (hover:hover) and (pointer:fine)') : null;
    function canHoverScroll(e) {
        return !!hoverQuery && hoverQuery.matches && e.originalEvent.pointerType === 'mouse';
    }
    var $previewBtn = $();
    var previewFrame = 0;

    // 카드별 미리보기 상태 — 트랙과 이미지는 처음 호버한 카드에서 한 번만 만들고, 불러오기는 스크롤 위치에 맞춰 조금씩
    function previewState($btn) {
        var state = $btn.data('preview');
        if (state) return state;
        var folder = $btn.data('folder');
        var $track = $('<span class="thumb_preview_track"></span>');
        $btn.append($('<span class="thumb_preview" aria-hidden="true"></span>').append($track));
        var imgs = detailImages(folder, true);
        state = { track: $track[0], imgs: imgs, ready: [], legacy: !imgs };
        if (imgs) {
            $track.append(imgs);
            state.anims = [];
            $.each(imgs, function(i, img) {
                img.addEventListener('load', function() {
                    // 디코딩이 끝난 이미지만 화면에 들이므로 스크롤 도중 디코딩 때문에 멈추지 않음
                    var mark = function() {
                        if (!img.getAttribute('src')) return;
                        state.ready[i] = true;
                        loadAnim(state, img);
                    };
                    if (img.decode) img.decode().then(mark, mark);
                    else mark();
                });
                img.addEventListener('error', function() {
                    if (!img.getAttribute('src')) return; // 호버를 떠나 요청을 취소한 경우
                    img.style.display = 'none';
                    state.ready[i] = true;
                    state.width = 0; // 위치 다시 계산
                });
            });
        } else {
            state.allSettled = false;
            fillDetailList($track, folder).then(function() { state.allSettled = true; });
        }
        $btn.data('preview', state);
        return state;
    }

    // 첫 프레임이 보인 뒤 움직이는 축소본을 따로 받아, 디코딩까지 끝나면 같은 자리에서 교체 (크기가 같아 화면이 밀리지 않음)
    function loadAnim(state, img) {
        var anim = img.getAttribute('data-anim');
        if (!anim || img.getAttribute('src') === anim || img.__anim) return;
        var pre = new Image();
        img.__anim = pre;
        state.anims.push(pre);
        pre.onload = function() {
            var swap = function() {
                img.__anim = null;
                if ($previewBtn.data('preview') === state) img.setAttribute('src', anim);
            };
            if (pre.decode) pre.decode().then(swap, swap);
            else swap();
        };
        pre.onerror = function() { img.__anim = null; };
        pre.src = anim;
    }

    // 이미지 크기(width/height 속성)로 각 이미지의 위치를 계산 — 매 프레임 레이아웃을 읽지 않음
    function previewLayout(state, width) {
        var y = 0;
        state.tops = [];
        $.each(state.imgs, function(i, img) {
            state.tops[i] = y;
            if (img.style.display !== 'none') y += width * img.getAttribute('height') / img.getAttribute('width');
        });
        state.total = y;
        state.width = width;
    }

    // 앞에서부터 연속으로 준비된 이미지의 끝까지만 스크롤 (늦게 받은 중간 이미지 때문에 화면이 튀지 않게)
    function previewReadyEnd(state) {
        for (var i = 0; i < state.imgs.length; i++) {
            if (!state.ready[i]) return state.tops[i];
        }
        return state.total;
    }

    // 지금 보이는 곳에서 upto(px) 아래까지의 이미지만 순서대로 요청, 동시에 2장까지
    function previewLoad(state, upto) {
        var loading = 0;
        $.each(state.imgs, function(i, img) {
            if (img.getAttribute('src') && !state.ready[i]) loading++;
        });
        for (var i = 0; i < state.imgs.length && loading < 2; i++) {
            if (state.tops[i] > upto) break;
            var img = state.imgs[i];
            if (img.getAttribute('src')) continue;
            if (i === 0 && 'fetchPriority' in img) img.fetchPriority = 'high';
            img.setAttribute('src', img.getAttribute('data-src'));
            loading++;
        }
    }

    // 원본 경로 폴더(웹용 목록 없음): 불러온 이미지의 실제 위치로 계산
    function previewLimit(track) {
        var imgs = track.children;
        for (var i = 0; i < imgs.length; i++) {
            if (!(imgs[i].complete && imgs[i].naturalWidth)) return imgs[i].offsetTop;
        }
        return track.offsetHeight;
    }

    function startPreview($btn) {
        if ($detail.is(':visible')) return;
        stopPreview();
        $previewBtn = $btn;
        var state = previewState($btn);
        var track = state.track;
        var box = $btn[0];
        var boxW = box.clientWidth;
        var boxH = box.clientHeight;
        var offset = 0;
        var last = 0;

        track.style.transform = 'translate3d(0, 0, 0)';
        if (!state.legacy) {
            // 지난 호버에서 취소된 움직이는 축소본을 다시 요청
            $.each(state.imgs, function(i, img) { if (state.ready[i]) loadAnim(state, img); });
        }

        function step(now) {
            if ($previewBtn[0] !== box) return;
            var firstReady, end, total, done;
            if (state.legacy) {
                var first = track.children[0];
                firstReady = first && first.complete && first.naturalWidth;
                end = previewLimit(track);
                total = track.offsetHeight;
                done = state.allSettled;
            } else {
                if (state.width !== boxW) previewLayout(state, boxW);
                previewLoad(state, offset + boxH * 3);
                firstReady = state.ready[0] === true;
                end = previewReadyEnd(state);
                total = state.total;
                done = end >= total;
            }
            if (firstReady) {
                $btn.addClass('is_preview');
                var dt = last ? Math.min(now - last, 100) / 1000 : 0;
                var max = Math.max(0, end - boxH);
                offset = Math.min(offset + boxW * previewSpeed * dt, max);
                track.style.transform = 'translate3d(0, ' + (-offset) + 'px, 0)';
                if (done && offset >= Math.max(0, total - boxH)) return;
            }
            last = now;
            previewFrame = requestAnimationFrame(step);
        }
        previewFrame = requestAnimationFrame(step);
    }

    function stopPreview() {
        cancelAnimationFrame(previewFrame);
        if ($previewBtn.length) {
            $previewBtn.removeClass('is_preview');
            // 아직 받는 중인 이미지는 요청을 취소 — 빠르게 여러 카드를 지나가도 다음 카드가 대역폭을 기다리지 않게
            var state = $previewBtn.data('preview');
            if (state && state.imgs) {
                $.each(state.imgs, function(i, img) {
                    if (img.getAttribute('src') && !img.complete) img.removeAttribute('src');
                    if (img.__anim) {
                        img.__anim.onload = img.__anim.onerror = null;
                        img.__anim.src = ''; // 받는 중인 움직이는 축소본도 취소
                        img.__anim = null;
                    }
                });
                state.anims = [];
            }
        }
        $previewBtn = $();
    }

    /* Website 썸네일 호버 스크롤 — 프레임은 고정, 이미지만 이동 */
    var webReturnTime = 0.6; // 맨 위로 돌아오는 시간(초)
    var webScrollSlow = 1.3; // Detail Page 미리보기보다 30% 느리게
    var $webBtn = $('#work .web_btn');

    function webScroll($btn, toBottom) {
        var img = $btn.children('img')[0];
        if (!img || $btn.hasClass('is_contain')) return;
        if (toBottom) {
            // 포인터가 올라간 카드만 움직이게 — 다른 카드는 돌아가는 중이어도 바로 제자리로
            $webBtn.not($btn).children('img').css({ transition: 'none', transform: '' });
            if (!img.complete || !img.naturalWidth) {
                $(img).one('load', function() { if ($btn.data('hover')) webScroll($btn, true); });
                return;
            }
        }
        var go = function() {
            if (toBottom && !$btn.data('hover')) return;
            var distance = Math.max(0, img.offsetHeight - $btn[0].clientHeight);
            if (toBottom && distance < 1) return;
            var duration = toBottom ? distance / ($btn[0].clientWidth * previewSpeed) * webScrollSlow : webReturnTime;
            img.style.transition = 'transform ' + duration + 's ' + (toBottom ? 'linear' : 'ease');
            img.style.transform = 'translate3d(0, ' + (toBottom ? -distance : 0) + 'px, 0)';
        };
        // 디코딩을 마친 뒤 출발 — 시작 순간 멈칫하지 않게
        if (toBottom && img.decode) img.decode().then(go, go);
        else go();
    }

    if (!previewReduce) {
        $webBtn.on('pointerenter', function(e) {
            if (!canHoverScroll(e)) return;
            $(this).data('hover', true);
            webScroll($(this), true);
        });
        $webBtn.on('pointerleave', function() {
            $(this).data('hover', false);
            webScroll($(this), false);
        });
    }

    if (!previewReduce) {
        $thumbBtn.on('pointerenter', function(e) {
            if (canHoverScroll(e)) startPreview($(this));
        });
        $thumbBtn.on('pointerleave', function() {
            if ($previewBtn.is(this)) stopPreview();
        });
    }

    // 창을 줄여 조건에서 벗어나면 진행 중인 호버 스크롤을 멈추고 맨 위로
    if (hoverQuery) {
        var onHoverQueryChange = function() {
            if (hoverQuery.matches) return;
            stopPreview();
            $('#work .web_btn img').css({ transition: 'none', transform: '' });
        };
        if (hoverQuery.addEventListener) hoverQuery.addEventListener('change', onHoverQueryChange);
        else if (hoverQuery.addListener) hoverQuery.addListener(onHoverQueryChange);
    }

    // work.html#website 처럼 주소에 카테고리가 있으면 해당 목록으로 시작 (모바일 메뉴 링크)
    var startCategory = window.location.hash.slice(1);
    if (startCategory) $category.filter('[data-category="' + startCategory + '"]').trigger('click');
});
