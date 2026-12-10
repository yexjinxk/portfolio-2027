$(document).ready(function() {
    setInitialState();
    setInitialPagination();

    let isAnimating = false;
    let isSlidingActive = false;
    let slideInterval;
    let indices = [0, 0, 0, 0];
    let isFirstSlide = true;

    let project1Animated = false;
    let project2Animated = false;
    let project3Animated = false;

    $(window).scroll(function() {
        var scrollPos = $(document).scrollTop();
        var windowHeight = $(window).height(); 
        var documentHeight = $(document).height(); 
        var homeSection = $('#home').offset().top;
        var aboutSection = $('#about').offset().top;
        var project1Height = $('#project1').outerHeight();
        var project2Height = $('#project2').outerHeight();
        var project3Height = $('#project3').outerHeight(); 
        var project1Section = $('#project1').offset().top;
        var project2Section = $('#project2').offset().top;
        var project3Section = $('#project3').offset().top; 
        var designSection = $('#design').offset().top;
        var footerSection = $('#footer').offset().top;
        var skillsSection = $('#skills').offset().top;
        var skillsHeight = $('#skills').outerHeight();

        if (scrollPos + windowHeight >= project1Section + (project1Height / 2) && !project1Animated) {
            $('.project1_ct').addClass('animate');
            project1Animated = true; 
        }

        if (scrollPos + windowHeight >= project2Section + (project2Height / 2) && !project2Animated) {
            $('.project2_ct').addClass('animate');
            project2Animated = true; 
        }

        if (scrollPos + windowHeight >= project3Section + (project3Height / 2) && !project3Animated) {
            $('.project3_ct').addClass('animate');
            project3Animated = true; 
        }

        $('.gnb li a').removeClass('active');
        $('.sideNav li a').css('background-color', '');

        if (scrollPos >= designSection && !isSlidingActive) {
            isSlidingActive = true; 
            startSliding(); 
        }

        if (scrollPos < designSection && isSlidingActive) {
            stopSliding(); 
        }

        if (scrollPos + windowHeight >= documentHeight) {
            $('.sideNav li:nth-child(7) a').css('background-color', '#425ce0');
        } else if (scrollPos >= homeSection && scrollPos < aboutSection) {
            $('.gnb li:nth-child(1) a').addClass('active');
            $('.sideNav li:nth-child(1) a').css('background-color', '#425ce0');
        } else if (scrollPos >= aboutSection && scrollPos < skillsSection) {
            $('.gnb li:nth-child(2) a').addClass('active');
            $('.sideNav li:nth-child(2) a').css('background-color', '#425ce0'); 
        } else if (scrollPos >= project1Section && scrollPos < project2Section) {
            $('.gnb li:nth-child(3) a').addClass('active'); 
            $('.sideNav li:nth-child(3) a').css('background-color', '#425ce0');
        } else if (scrollPos >= project2Section && scrollPos < project3Section) {
            $('.gnb li:nth-child(3) a').addClass('active');
            $('.sideNav li:nth-child(4) a').css('background-color', '#425ce0'); 
        } else if (scrollPos >= project3Section && scrollPos < designSection) {
            $('.gnb li:nth-child(3) a').addClass('active');
            $('.sideNav li:nth-child(5) a').css('background-color', '#425ce0'); 
        } else if (scrollPos >= designSection && scrollPos < (designSection + $('#design').outerHeight())) {
            $('.gnb li:nth-child(4) a').addClass('active');
            $('.sideNav li:nth-child(6) a').css('background-color', '#425ce0');
        } else if (scrollPos >= footerSection && scrollPos < (footerSection + $('#footer').outerHeight())) {
            $('.sideNav li:nth-child(7) a').css('background-color', '#425ce0');
        }

        if (scrollPos + windowHeight > skillsSection && scrollPos < skillsSection + skillsHeight) {
            if (!isAnimating) {
                resetSkillBars(); 
                animateSkillBars(); 
                isAnimating = true; 
            }
        } else {
            resetSkillBars();
            isAnimating = false; // 섹션을 벗어나면 다시 들어올 때 재생되도록
        }
    });

    function setInitialState() {
        $('.gnb li:nth-child(1) a').addClass('active');
        $('.sideNav li:nth-child(1) a').css('background-color', '#425ce0');
    }

    function setInitialPagination() {
        $('#cardnews .design-container').each(function() {
            $(this).find('.pagination-bullet').eq(0).css('background-color', '#425ce0');
        });
    }

    function startSliding() {
        slideInterval = setInterval(function() {
            slide();
            if (isFirstSlide) {
                clearInterval(slideInterval);
                slideInterval = setInterval(slide, 3000); 
                isFirstSlide = false; 
            }
        }, 1000);
    }

    function stopSliding() {
        clearInterval(slideInterval);
        isSlidingActive = false; 
    }

    function resetSkillBars() {
        $('.pbar').css('width', '0');
    }

    function animateSkillBars() {
        $('.pbar').each(function() {
            const percentage = $(this).css('--p');
            $(this).animate({ width: percentage }, 1000);
        });
    }

    function slide() {
        $('#cardnews .design-box').each(function(index) {
            let $currentUl = $(this);
            let currentInx = indices[index]; 

            let $currentLi = $currentUl.find('li').eq(currentInx);
            $currentLi.animate({ left: '-100%' }, 600);

            currentInx++;
            if (currentInx >= $currentUl.find('li').length) currentInx = 0;

            $currentUl.find('li').eq(currentInx).css('left', '100%').animate({ left: '0' }, 600);

            indices[index] = currentInx;

            updatePaginationBullets(index, currentInx);
        });
    }

    function updatePaginationBullets(boxIndex, activeIndex) {
        $('#cardnews .design-container').eq(boxIndex).find('.pagination-bullet').css('background-color', 'rgba(66, 92, 224, .4)');
        $('#cardnews .design-container').eq(boxIndex).find('.pagination-bullet').eq(activeIndex).css('background-color', '#425ce0');
    }
});
