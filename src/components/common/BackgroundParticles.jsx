import { useEffect, useRef } from "react";
import { flightTarget, glide } from "./flight";
import { canSkip, isShown, onQuality, pixelRatio } from "./quality";

export default function UltimateCyberSpaceBackground() {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d", { alpha: false });
    if (!ctx) return;

    // السديم ناعم، فيُرسم مصغّرًا ثم يُكبَّر: نفس الشكل بجزء بسيط من التكلفة
    const CLOUD_SCALE = 1 / 6;
    const clouds = document.createElement("canvas");
    const cloudCtx = clouds.getContext("2d", { alpha: false });

    let animationId;
    let stars = [];
    let nebulae = [];
    let shootingStars = []; // نظام الشهب الجديد
    let width = 0;
    let height = 0;
    let camera = 0;
    let lastFrame = performance.now();
    let mouse = { x: 0, y: 0, targetX: 0, targetY: 0 };

    // كم يقطع الطيران من عمق النجوم مع كل شاشة نزول
    const STAR_SPEED = 0.55;

    const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    // ألوان النجوم: أبيض + أزرق بارد + دافئ خفيف
    const palette = [
      "255, 255, 255",
      "236, 244, 255",
      "209, 227, 255",
      "186, 212, 255",
      "255, 233, 201",
    ];

    // نرسم توهج كل لون مرة واحدة ثم نعيد استخدامه بدل حساب تدرّج لكل نجمة في كل إطار
    const glowSprites = palette.map((rgb) => {
      const sprite = document.createElement("canvas");
      sprite.width = sprite.height = 64;
      const sctx = sprite.getContext("2d");
      const grad = sctx.createRadialGradient(32, 32, 0, 32, 32, 32);
      grad.addColorStop(0, `rgba(${rgb}, 1)`);
      grad.addColorStop(0.2, `rgba(${rgb}, 0.35)`);
      grad.addColorStop(1, `rgba(${rgb}, 0)`);
      sctx.fillStyle = grad;
      sctx.fillRect(0, 0, 64, 64);
      return sprite;
    });

    // المواقع نِسَب من الشاشة (0-1) حتى لا تقفز النجوم عند تغيّر المقاس
    const BRIGHT_COUNT = 5;
    const createStar = (bright) => ({
      nx: Math.random(),
      ny: Math.random(),
      r: bright ? 1.3 + Math.random() * 0.7 : 0.35 + Math.random() ** 3 * 0.75,
      alpha: bright ? 0.8 + Math.random() * 0.2 : 0.25 + Math.random() * 0.5,
      depth: bright ? 0.7 + Math.random() * 0.3 : 0.1 + Math.random() * 0.4,
      // بُعد النجمة أمام الكاميرا (1 = الأبعد)
      z: Math.random(),
      tint: Math.floor(Math.random() * palette.length),
      // دورة وميض هادئة بين 4 و10 ثوانٍ
      twinkleSpeed: (Math.PI * 2) / (4000 + Math.random() * 6000),
      phase: Math.random() * Math.PI * 2,
      bright,
    });
    const brightStars = Array.from({ length: BRIGHT_COUNT }, () => createStar(true));
    const smallStars = Array.from({ length: 2000 }, () => createStar(false));

    // 0 = وسط منطقة النص في الواجهة، 1 = خارجها
    const outsideText = (nx, ny) => {
      const mobile = width < 992;
      const dx = (nx - (mobile ? 0.45 : 0.27)) / (mobile ? 0.65 : 0.27);
      const dy = (ny - (mobile ? 0.3 : 0.48)) / (mobile ? 0.28 : 0.34);
      return Math.min(1, dx * dx + dy * dy);
    };

    const setSize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      // دقة شاشات Retina (بحد أقصى 2 حفاظًا على الأداء)
      const dpr = pixelRatio(2);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      clouds.width = Math.ceil(width * CLOUD_SCALE);
      clouds.height = Math.ceil(height * CLOUD_SCALE);
      cloudCtx.setTransform(clouds.width / width, 0, 0, clouds.height / height, 0, 0);

      const centerX = width * 0.5;
      const centerY = height * 0.5;

      // 1. 🌌 نجوم صغيرة حسب مساحة الشاشة + عدد قليل من النجوم اللامعة بعيدًا عن النص
      const smallCount = Math.min(smallStars.length, Math.round((width * height) / 900));
      stars = [
        ...smallStars.slice(0, smallCount),
        ...brightStars.filter((s) => outsideText(s.nx, s.ny) === 1),
      ];

      // 2. سحب السديم (Nebula Clouds) لتعطي عمقاً أزرق خلف النجوم
      const nebulaColors = [
        "rgba(56, 189, 248",
        "rgba(96, 165, 250",
        "rgba(14, 40, 90",
      ];
      nebulae = Array.from({ length: 4 }, (_, i) => ({
        x: centerX + (Math.random() - 0.5) * 200,
        y: centerY + (Math.random() - 0.5) * 200,
        radius: Math.random() * (width * 0.3) + width * 0.25,
        color: nebulaColors[i % nebulaColors.length],
        maxOpacity: 0.07,
        angle: Math.random() * Math.PI * 2,
        orbitSpeed: 0.00005,
        distance: Math.random() * 120,
      }));

    };

    // ✨ دالة رسم النجمة ذات الـ 4 زوايا الحادة (✨)
    const drawSparkleStar = (ctx, cx, cy, spikes, outerRadius, innerRadius, color) => {
      let rot = (Math.PI / 2) * 3;
      let x = cx;
      let y = cy;
      const step = Math.PI / spikes;

      ctx.beginPath();
      ctx.moveTo(cx, cy - outerRadius);
      for (let i = 0; i < spikes; i++) {
        x = cx + Math.cos(rot) * outerRadius;
        y = cy + Math.sin(rot) * outerRadius;
        ctx.lineTo(x, y);
        rot += step;

        x = cx + Math.cos(rot) * innerRadius;
        y = cy + Math.sin(rot) * innerRadius;
        ctx.lineTo(x, y);
        rot += step;
      }
      ctx.lineTo(cx, cy - outerRadius);
      ctx.closePath();
      ctx.fillStyle = color;
      ctx.fill();
    };

    // دالة لتوليد شهاب جديد بشكل عشوائي ومستمر
    const createShootingStar = () => {
      if (prefersReducedMotion) return;
      // نقطة انطلاق عشوائية من الأعلى أو اليسار
      const startAtTop = Math.random() > 0.5;
      shootingStars.push({
        x: startAtTop ? Math.random() * width : -50,
        y: startAtTop ? -50 : Math.random() * (height * 0.5),
        length: Math.random() * 80 + 60, // طول خط الشهاب
        speed: Math.random() * 12 + 8,   // سرعة المرور الخاطف
        dx: Math.random() * 4 + 6,       // اتجاه الحركة لليمين
        dy: Math.random() * 3 + 4,       // اتجاه الحركة للأسفل
        opacity: Math.random() * 0.5 + 0.5,
        color: Math.random() > 0.5 ? "rgba(56, 189, 248" : "rgba(125, 211, 252",
      });
    };

    // 🌍 أفق كوكب كبير أسفل الواجهة، يختفي تدريجيًا مع النزول في الصفحة
    const drawHorizon = () => {
      const fade = 1 - window.scrollY / (height * 0.6);
      if (fade <= 0) return;

      const R = Math.max(width * 1.15, 900);
      const rise = width < 992 ? 24 : Math.min(80, height * 0.08);
      const top = height - rise + mouse.y * 10 + window.scrollY * 0.45; // نحلّق فوقه ونتركه خلفنا
      const cx = width * 0.5 + mouse.x * 20;
      const cy = top + R;

      ctx.save();
      ctx.globalAlpha = Math.min(1, fade);

      // الغلاف الجوي فوق الحافة
      const air = ctx.createRadialGradient(cx, cy, R, cx, cy, R + 90);
      air.addColorStop(0, "rgba(56, 189, 248, 0.32)");
      air.addColorStop(0.25, "rgba(14, 165, 233, 0.12)");
      air.addColorStop(1, "rgba(14, 165, 233, 0)");
      ctx.fillStyle = air;
      ctx.beginPath();
      ctx.arc(cx, cy, R + 90, 0, Math.PI * 2);
      ctx.fill();

      // جسم الكوكب
      const body = ctx.createRadialGradient(cx, cy, R - 80, cx, cy, R);
      body.addColorStop(0, "#010510");
      body.addColorStop(0.7, "#04142e");
      body.addColorStop(1, "#0b3a6b");
      ctx.fillStyle = body;
      ctx.beginPath();
      ctx.arc(cx, cy, R, 0, Math.PI * 2);
      ctx.fill();

      // الحافة المضيئة، أقوى في الوسط
      const rim = ctx.createLinearGradient(0, 0, width, 0);
      rim.addColorStop(0, "rgba(125, 211, 252, 0.05)");
      rim.addColorStop(0.5, "rgba(186, 230, 253, 0.95)");
      rim.addColorStop(1, "rgba(125, 211, 252, 0.05)");
      ctx.strokeStyle = rim;
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.restore();
    };

    let drawn = 0;
    const draw = () => {
      if (!prefersReducedMotion) {
        animationId = requestAnimationFrame(draw);
        // لا نرسم ما لا يُرى، ونكتفي بنصف الإطارات على الأجهزة الأضعف عندما لا يكون هناك طيران
        const started = performance.now();
        const flying = Math.abs(flightTarget() - camera) > 0.002;
        if (!isShown(canvas) || (!flying && canSkip(started, drawn))) return;
        drawn = started;
      }

      // تفاعل الكاميرا المريح مع حركة الماوس
      mouse.x += (mouse.targetX - mouse.x) * 0.03;
      mouse.y += (mouse.targetY - mouse.y) * 0.03;

      // خلفية الفضاء السوداء المطلقة
      cloudCtx.globalCompositeOperation = "source-over";
      cloudCtx.fillStyle = "#000000";
      cloudCtx.fillRect(0, 0, width, height);

      const time = Date.now();
      const centerX = width * 0.5;
      const centerY = height * 0.5;

      // --- أولاً: رسم سحب السديم الغازية خلف النجوم ---
      cloudCtx.globalCompositeOperation = "screen";
      nebulae.forEach((n) => {
        n.angle += n.orbitSpeed;
        const curX = centerX + Math.cos(n.angle) * n.distance + (mouse.x * 12);
        const curY = centerY + Math.sin(n.angle) * n.distance + (mouse.y * 12);

        const grad = cloudCtx.createRadialGradient(curX, curY, 0, curX, curY, n.radius);
        grad.addColorStop(0, `${n.color}, ${n.maxOpacity})`);
        grad.addColorStop(0.5, `${n.color}, ${n.maxOpacity * 0.3})`);
        grad.addColorStop(1, "rgba(0,0,0,0)");
        
        cloudCtx.fillStyle = grad;
        cloudCtx.beginPath();
        cloudCtx.arc(curX, curY, n.radius, 0, Math.PI * 2);
        cloudCtx.fill();
      });
      ctx.drawImage(clouds, 0, 0, width, height);

      // --- ثانياً: نظام الشهب (الخطوط المارة الخاطفة) ---
      if (Math.random() < 0.0013 && shootingStars.length < 1) {
        createShootingStar(); // شهاب واحد كل 13 ثانية تقريبًا
      }

      shootingStars.forEach((ss, index) => {
        ss.x += ss.dx;
        ss.y += ss.dy;

        // رسم خط الشهاب المتدرج الذيل
        const headX = ss.x + ss.dx * (ss.length / 10);
        const headY = ss.y + ss.dy * (ss.length / 10);
        
        const meteorGrad = ctx.createLinearGradient(ss.x, ss.y, headX, headY);
        meteorGrad.addColorStop(0, `${ss.color}, 0)`); // الذيل يختفي في الظلام
        meteorGrad.addColorStop(1, `${ss.color}, ${ss.opacity})`); // رأس الشهاب مضيء

        ctx.strokeStyle = meteorGrad;
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(ss.x, ss.y);
        ctx.lineTo(headX, headY);
        ctx.stroke();

        // إخراج الشهاب من المصفوفة إذا خرج تماماً عن حدود الشاشة
        if (ss.x > width + ss.length || ss.y > height + ss.length) {
          shootingStars.splice(index, 1);
        }
      });

      // --- ثالثاً: رسم النجوم بطبقات عمق ولمعان طبيعي ---
      // النزول في الصفحة يطير بالكاميرا إلى الأمام: النجوم تقترب من الوسط نحو الأطراف
      const now = performance.now();
      const before = camera;
      camera = glide(camera, prefersReducedMotion ? 0 : flightTarget(), Math.min(0.05, (now - lastFrame) / 1000));
      lastFrame = now;
      const step = camera - before;

      stars.forEach((s) => {
        const swayX = mouse.x * (8 + s.depth * 22);
        const swayY = mouse.y * (8 + s.depth * 22);
        const twinkle = 0.85 + Math.sin(time * s.twinkleSpeed + s.phase) * 0.15;

        if (s.bright) {
          // نجوم بعيدة جدًا: تتباعد عن الوسط ببطء
          const spread = 1 + camera * 0.18 * s.depth;
          const rx = centerX + (s.nx - 0.5) * width * spread + swayX;
          const ry = centerY + (s.ny - 0.5) * height * spread + swayY;
          const alpha = s.alpha * twinkle;
          const glow = s.r * 7;
          ctx.globalAlpha = alpha * 0.7;
          ctx.drawImage(glowSprites[s.tint], rx - glow, ry - glow, glow * 2, glow * 2);
          ctx.globalAlpha = alpha;
          drawSparkleStar(ctx, rx, ry, 4, s.r * 4.5 * twinkle, s.r * 0.4, `rgb(${palette[s.tint]})`);
          return;
        }

        const z = (((s.z - camera * STAR_SPEED) % 1) + 1) % 1;
        if (z < 0.06) return;
        const px = (s.nx - 0.5) * width * 1.06;
        const py = (s.ny - 0.5) * height * 1.06;
        const rx = centerX + px / z + swayX;
        const ry = centerY + py / z + swayY;
        if (rx < -20 || rx > width + 20 || ry < -20 || ry > height + 20) return;

        // تظهر تدريجيًا من البعيد، وتخفت خلف النص
        const far = Math.min(1, (1 - z) * 6) * Math.min(1, (z - 0.06) * 12);
        const dim = 0.4 + 0.6 * outsideText(rx / width, ry / height);
        const r = s.r * Math.min(2, 0.75 + 0.25 / z);
        const glow = r * 2.6;
        const alpha = s.alpha * twinkle * far * dim;

        // أثناء الطيران تترك النجمة خطًا قصيرًا خلفها
        const previousZ = z + step * STAR_SPEED * 2.5;
        const tailX = (px / z - px / previousZ);
        const tailY = (py / z - py / previousZ);
        const tail = previousZ > 0.06 ? Math.hypot(tailX, tailY) : 0;
        if (tail > 1.5) {
          const k = Math.min(1, 90 / tail);
          ctx.globalAlpha = alpha * 0.55;
          ctx.strokeStyle = `rgb(${palette[s.tint]})`;
          ctx.lineWidth = r * 1.1;
          ctx.beginPath();
          ctx.moveTo(rx - tailX * k, ry - tailY * k);
          ctx.lineTo(rx, ry);
          ctx.stroke();
        }
        ctx.globalAlpha = alpha;
        ctx.drawImage(glowSprites[s.tint], rx - glow, ry - glow, glow * 2, glow * 2);
      });
      ctx.globalAlpha = 1;

      // --- رابعاً: أفق الكوكب ---
      drawHorizon();
    };

    const handleMouseMove = (e) => {
      mouse.targetX = (e.clientX / window.innerWidth) - 0.5;
      mouse.targetY = (e.clientY / window.innerHeight) - 0.5;
    };

    const handleTouchMove = (e) => {
      if (e.touches.length > 0) {
        mouse.targetX = (e.touches[0].clientX / window.innerWidth) - 0.5;
        mouse.targetY = (e.touches[0].clientY / window.innerHeight) - 0.5;
      }
    };

    setSize();
    draw();

    const handleResize = () => {
      setSize();
      if (prefersReducedMotion) draw();
    };

    window.addEventListener("resize", handleResize);
    const stopQuality = onQuality(handleResize);
    if (prefersReducedMotion) window.addEventListener("scroll", draw, { passive: true });
    window.addEventListener("mousemove", handleMouseMove);
    window.addEventListener("touchmove", handleTouchMove, { passive: true });

    return () => {
      stopQuality();
      window.removeEventListener("resize", handleResize);
      window.removeEventListener("scroll", draw);
      window.removeEventListener("mousemove", handleMouseMove);
      window.removeEventListener("touchmove", handleTouchMove);
      cancelAnimationFrame(animationId);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      style={{
        position: "fixed",
        inset: 0,
        width: "100%",
        height: "100%",
        zIndex: 0,
        pointerEvents: "none",
        background: "#000000",
      }}
      aria-hidden="true"
    />
  );
}