/* ==========================================================================
   hero_interactive.js — 히어로 섹션 마우스 반응형 애니메이션
   home.html {% block extra_js %} 안, form.js 다음에 <script src>로 로드
   의존성: 없음 (vanilla JS)

   구현 기술:
   - lerp(선형보간): 커서 글로우와 오로라가 목표값을 향해 매 프레임 조금씩 이동
     → 뚝뚝 끊기지 않고 유체처럼 부드럽게 따라오는 효과
   - Magnetic repel: 마우스와 요소 사이 거리에 반비례해서 요소가 살짝 끌려오는 효과
     data-hero-mag 속성값으로 강도 조절 (낮을수록 약함)
   - Aurora: radial-gradient의 중심 좌표를 JS로 실시간 갱신
     lerp 계수를 낮게(0.02~0.03) 설정해 마우스보다 훨씬 느리게 반응 → 자연스러운 흐름
   - Click ripple: 클릭 위치에서 퍼지는 원형 파문
   ========================================================================== */

(function () {
    'use strict';

    /* ── 초기화 ── */
    function initHeroInteractive() {
        const hero = document.querySelector('.hero-landing');
        const heroWrap = document.querySelector('.view-hero-fullwidth') || hero;
        if (!hero) return;

        /* 이미 초기화된 경우 스킵 */
        if (hero.dataset.interactiveInit) return;
        hero.dataset.interactiveInit = '1';
        hero.classList.add('js-interactive');

        /* ── DOM 생성 ── */
        const auroraLayer = document.createElement('div');
        auroraLayer.className = 'hero-aurora-js';
        heroWrap.insertBefore(auroraLayer, heroWrap.firstChild);

        const glowEl = document.createElement('div');
        glowEl.className = 'hero-cursor-glow';
        heroWrap.insertBefore(glowEl, heroWrap.firstChild);

        const rippleContainer = document.createElement('div');
        rippleContainer.className = 'hero-ripple-container';
        heroWrap.insertBefore(rippleContainer, heroWrap.firstChild);

        /* ── magnetic 대상 설정 ── */
        const inner = hero.querySelector('.hero-landing-inner');
        if (inner) {
            inner.querySelectorAll('.htb').forEach(el => el.dataset.heroMag = '3');
        }
        const titleEl = hero.querySelector('.hero-title');
        const subEl   = hero.querySelector('.hero-sub');
        const ctaEl   = hero.querySelector('.hero-cta-btn');
        if (titleEl) titleEl.dataset.heroMag = '2';
        if (subEl)   subEl.dataset.heroMag   = '1.5';
        if (ctaEl)   ctaEl.dataset.heroMag   = '3';
        hero.querySelectorAll('.hero-stat').forEach(el => el.dataset.heroMag = '4');

        /* ── 상태값 ── */
        let isInside = false;

        /* 커서 글로우 lerp */
        let glowTargetX = 0, glowTargetY = 0;
        let glowCurX    = 0, glowCurY    = 0;

        /* 오로라 파라미터 — 현재값/목표값 */
        const aur = {
            x1: 55, y1: 30, r1: 0.16,
            x2: 20, y2: 70, r2: 0.09,
            tx1: 55, ty1: 30, tr1: 0.16,
            tx2: 20, ty2: 70, tr2: 0.09,
        };

        /* ── 유틸 ── */
        function lerp(a, b, t) { return a + (b - a) * t; }

        /* ── rAF 루프 ── */
        function tick() {
            /* 커서 글로우 (빠름) */
            glowCurX = lerp(glowCurX, glowTargetX, 0.12);
            glowCurY = lerp(glowCurY, glowTargetY, 0.12);
            glowEl.style.left = glowCurX + 'px';
            glowEl.style.top  = glowCurY + 'px';

            /* 오로라 파라미터 보간 (느림 — 자연스러운 흐름) */
            aur.x1 = lerp(aur.x1, aur.tx1, 0.025);
            aur.y1 = lerp(aur.y1, aur.ty1, 0.025);
            aur.r1 = lerp(aur.r1, aur.tr1, 0.025);
            aur.x2 = lerp(aur.x2, aur.tx2, 0.018);
            aur.y2 = lerp(aur.y2, aur.ty2, 0.018);
            aur.r2 = lerp(aur.r2, aur.tr2, 0.018);

            auroraLayer.style.background = `
                radial-gradient(ellipse 62% 52% at ${aur.x1.toFixed(2)}% ${aur.y1.toFixed(2)}%,
                    rgba(139,92,246,${aur.r1.toFixed(3)}) 0%, transparent 65%),
                radial-gradient(ellipse 42% 40% at ${aur.x2.toFixed(2)}% ${aur.y2.toFixed(2)}%,
                    rgba(217,70,239,${aur.r2.toFixed(3)}) 0%, transparent 60%)
            `;

            requestAnimationFrame(tick);
        }
        tick();

        /* ── mousemove ── */
        hero.addEventListener('mousemove', function (e) {
            isInside = true;
            const r  = hero.getBoundingClientRect();
            const mx = e.clientX - r.left;
            const my = e.clientY - r.top;
            const px = mx / r.width;
            const py = my / r.height;

            /* 글로우 목표 */
            glowTargetX = mx;
            glowTargetY = my;

            /* 오로라 목표 — 너무 극단적으로 움직이지 않도록 범위 제한 */
            aur.tx1 = px * 100 * 0.65 + 18;
            aur.ty1 = py * 100 * 0.65 + 12;
            aur.tr1 = 0.14 + py * 0.07;
            aur.tx2 = 100 - px * 100 * 0.55 - 8;
            aur.ty2 = 100 - py * 100 * 0.50 - 8;
            aur.tr2 = 0.07 + px * 0.05;

            /* magnetic */
            hero.querySelectorAll('[data-hero-mag]').forEach(function (el) {
                const strength = parseFloat(el.dataset.heroMag);
                const er  = el.getBoundingClientRect();
                const ecx = er.left - r.left + er.width  / 2;
                const ecy = er.top  - r.top  + er.height / 2;
                const dx  = mx - ecx;
                const dy  = my - ecy;
                const dist = Math.sqrt(dx * dx + dy * dy);
                const maxDist = 340;
                if (dist < maxDist && dist > 0) {
                    const factor = (1 - dist / maxDist) * strength;
                    el.style.transform = `translate(${(dx / dist * factor).toFixed(2)}px, ${(dy / dist * factor).toFixed(2)}px)`;
                } else {
                    el.style.transform = '';
                }
            });
        });

        /* ── mouseleave — 오로라 기본 위치로 복귀 ── */
        hero.addEventListener('mouseleave', function () {
            isInside = false;
            aur.tx1 = 55; aur.ty1 = 30; aur.tr1 = 0.16;
            aur.tx2 = 20; aur.ty2 = 70; aur.tr2 = 0.09;
            hero.querySelectorAll('[data-hero-mag]').forEach(function (el) {
                el.style.transform = '';
            });
        });

        /* ── 클릭 ripple ── */
        hero.addEventListener('click', function (e) {
            const r    = hero.getBoundingClientRect();
            const size = Math.max(r.width, r.height) * 1.8;
            const div  = document.createElement('div');
            div.className = 'hero-ripple';
            div.style.cssText = [
                'left:'   + (e.clientX - r.left) + 'px',
                'top:'    + (e.clientY - r.top)  + 'px',
                'width:'  + size + 'px',
                'height:' + size + 'px',
            ].join(';');
            rippleContainer.appendChild(div);
            div.addEventListener('animationend', function () { div.remove(); });
        });

        /* ── CTA 버튼 내부 글로우 ── */
        if (ctaEl) {
            ctaEl.addEventListener('mousemove', function (e) {
                const r = e.currentTarget.getBoundingClientRect();
                const x = ((e.clientX - r.left) / r.width  * 100).toFixed(1);
                const y = ((e.clientY - r.top)  / r.height * 100).toFixed(1);
                e.currentTarget.style.setProperty('--hero-btn-mx', x + '%');
                e.currentTarget.style.setProperty('--hero-btn-my', y + '%');
            });
        }
    }

    /* DOMContentLoaded 이후 실행 */
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', initHeroInteractive);
    } else {
        initHeroInteractive();
    }

})();
