const canvas = document.getElementById('osu-background');
const context = canvas.getContext('2d');
const footer = document.querySelector('footer');

const circles = [];
let width = 0;
let height = 0;
let nextSpawn = 0;
let streamRemaining = 0;
let lastStreamPosition = null;
let nextCircleNumber = 1;

const streamEndNumbers = [4, 5, 7];

function resize() {
    const scale = Math.min(window.devicePixelRatio || 1, 2);
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = width * scale;
    canvas.height = height * scale;
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;
    context.setTransform(scale, 0, 0, scale, 0, 0);

    const footerTop = footer.getBoundingClientRect().top;
    for (const circle of circles) {
        circle.x = Math.max(circle.radius + 18, Math.min(width - circle.radius - 18, circle.x));
        circle.y = Math.max(circle.radius + 18, Math.min(footerTop - circle.radius - 50, circle.y));
    }
}

function canPlaceCircle(x, y, radius) {
    const inHeadingArea = x > width * 0.3 && x < width * 0.7 &&
        y > height * 0.27 && y < height * 0.58;
    const overlapsCircle = circles.some(circle =>
        Math.hypot(x - circle.x, y - circle.y) < radius + circle.radius + 8
    );
    const tooCloseToPrevious = lastStreamPosition &&
        Math.hypot(x - lastStreamPosition.x, y - lastStreamPosition.y) <
            radius + lastStreamPosition.radius + 8;

    return !inHeadingArea && !overlapsCircle && !tooCloseToPrevious;
}

function spawnCircle(now) {
    const radius = 30 + Math.random() * 10;
    const margin = radius + 18;
    const maxX = Math.max(margin, width - margin);
    const maxY = Math.max(margin, footer.getBoundingClientRect().top - radius - 50);
    let x = margin;
    let y = maxY;
    let positioned = false;

    for (let attempt = 0; attempt < 24; attempt++) {
        if (lastStreamPosition) {
            x = Math.max(margin, Math.min(maxX, lastStreamPosition.x + (Math.random() - 0.5) * 210));
            y = Math.max(margin, Math.min(maxY, lastStreamPosition.y + (Math.random() - 0.5) * 170));
        } else {
            x = margin + Math.random() * (maxX - margin);
            y = margin + Math.random() * (maxY - margin);
        }

        if (canPlaceCircle(x, y, radius)) {
            positioned = true;
            break;
        }
    }

    if (!positioned && lastStreamPosition) {
        const step = radius * 2.5;
        const offsets = [[1, 0], [0, -1], [0, 1], [-1, 0], [1, 1], [-1, 1], [1, -1], [-1, -1]];
        for (const [offsetX, offsetY] of offsets) {
            x = Math.max(margin, Math.min(maxX, lastStreamPosition.x + offsetX * step));
            y = Math.max(margin, Math.min(maxY, lastStreamPosition.y + offsetY * step));
            if (canPlaceCircle(x, y, radius)) {
                positioned = true;
                break;
            }
        }
    }

    if (!positioned) {
        const fallbackPoints = [[margin, margin], [maxX, margin], [margin, maxY], [maxX, maxY]];
        for (const [fallbackX, fallbackY] of fallbackPoints) {
            if (canPlaceCircle(fallbackX, fallbackY, radius)) {
                x = fallbackX;
                y = fallbackY;
                break;
            }
        }
    }

    circles.push({
        x,
        y,
        radius,
        number: nextCircleNumber,
        born: now,
        duration: 7000 + Math.random() * 2600
    });
    nextCircleNumber++;
    lastStreamPosition = { x, y, radius };
}

function spawnNext(now) {
    if (streamRemaining === 0) {
        const endNumber = streamEndNumbers[Math.floor(Math.random() * streamEndNumbers.length)];
        streamRemaining = endNumber;
        nextCircleNumber = 1;
        lastStreamPosition = null;
    }

    spawnCircle(now);
    streamRemaining--;
    nextSpawn = now + (streamRemaining > 0 ? 2100 : 2100 + Math.random() * 600);
    if (streamRemaining === 0) lastStreamPosition = null;
}

function draw(now) {
    context.clearRect(0, 0, width, height);

    if (now >= nextSpawn && circles.length < 7) {
        spawnNext(now);
    }

    for (let i = circles.length - 1; i >= 0; i--) {
        const circle = circles[i];
        const age = now - circle.born;
        const progress = Math.min(age / circle.duration, 1);

        const fade = Math.max(0, 1 - Math.max(0, age - circle.duration) / 350);
        if (fade === 0) {
            circles.splice(i, 1);
            continue;
        }

        const alpha = 0.44 * (1 - progress * 0.35) * fade;

        if (progress < 1) {
            const approachRadius = circle.radius + 42 * (1 - progress);
            context.beginPath();
            context.arc(circle.x, circle.y, approachRadius, 0, Math.PI * 2);
            context.strokeStyle = `rgba(255, 255, 255, ${alpha * 0.72})`;
            context.lineWidth = 1.5;
            context.stroke();
        }

        context.beginPath();
        context.arc(circle.x, circle.y, circle.radius, 0, Math.PI * 2);
        context.fillStyle = `rgba(168, 139, 119, ${alpha * 0.38})`;
        context.fill();

        context.beginPath();
        context.arc(circle.x, circle.y, circle.radius - 4.5, 0, Math.PI * 2);
        context.strokeStyle = `rgba(255, 255, 255, ${alpha})`;
        context.lineWidth = 2;
        context.stroke();

        context.beginPath();
        context.arc(circle.x, circle.y, circle.radius - 9.5, 0, Math.PI * 2);
        context.strokeStyle = `rgba(255, 255, 255, ${alpha * 0.42})`;
        context.lineWidth = 0.75;
        context.stroke();

        context.fillStyle = `rgba(255, 255, 255, ${Math.min(1, alpha * 1.15)})`;
        context.font = `400 ${Math.round(circle.radius * 0.72)}px Arial, sans-serif`;
        context.textAlign = 'center';
        context.textBaseline = 'middle';
        context.shadowColor = 'rgba(0, 0, 0, 0.55)';
        context.shadowBlur = 2;
        context.fillText(circle.number, circle.x, circle.y);
        context.shadowBlur = 0;
    }

    requestAnimationFrame(draw);
}

canvas.addEventListener('pointerdown', event => {
    for (let i = circles.length - 1; i >= 0; i--) {
        const circle = circles[i];
        const distance = Math.hypot(event.clientX - circle.x, event.clientY - circle.y);
        if (distance <= circle.radius + 12) {
            circles.splice(i, 1);
            return;
        }
    }
});

window.addEventListener('resize', resize);
resize();
requestAnimationFrame(draw);
