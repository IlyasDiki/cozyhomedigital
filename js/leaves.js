(function (root) {
  const RK = root.RK = root.RK || {};
  const SVG_NS = 'http://www.w3.org/2000/svg';
  const branchCount = 14;
  let layerSequence = 0;

  const palette = [
    { dark: '#294832', mid: '#52774c', light: '#b4ca7b', deep: '#3d5e3f' },
    { dark: '#36523a', mid: '#71915c', light: '#c1d18a', deep: '#4d7047' },
    { dark: '#485a35', mid: '#87964f', light: '#c5c477', deep: '#5a6e3d' },
    { dark: '#2e4d40', mid: '#639071', light: '#a8c989', deep: '#3e6c50' },
    { dark: '#415a36', mid: '#829d5a', light: '#c3d47f', deep: '#526f3d' }
  ];
  const shapes = [
    { length: 29, path: 'M 0 0 C 6 -11 20 -14 29 -3 C 23 7 9 10 0 0 Z' },
    { length: 25, path: 'M 0 0 C 4 -12 16 -14 25 -5 C 24 5 10 11 0 0 Z' },
    { length: 31, path: 'M 0 0 C 8 -9 22 -11 31 -1 C 22 8 9 9 0 0 Z' }
  ];

  function randomBetween(min, max) {
    return min + Math.random() * (max - min);
  }

  function svgElement(name, attributes) {
    const element = document.createElementNS(SVG_NS, name);
    Object.keys(attributes || {}).forEach(function (key) {
      element.setAttribute(key, attributes[key]);
    });
    return element;
  }

  function addGradient(defs, id, colors) {
    const gradient = svgElement('linearGradient', {
      id: id,
      x1: '0%',
      y1: '0%',
      x2: '100%',
      y2: '100%'
    });
    [
      { offset: '0%', color: colors.dark },
      { offset: '42%', color: colors.mid },
      { offset: '73%', color: colors.light },
      { offset: '100%', color: colors.deep }
    ].forEach(function (stopInfo) {
      gradient.append(svgElement('stop', {
        offset: stopInfo.offset,
        'stop-color': stopInfo.color
      }));
    });
    defs.append(gradient);
  }

  function bezierPoint(p0, p1, p2, p3, t) {
    const inverse = 1 - t;
    return {
      x: inverse * inverse * inverse * p0.x +
        3 * inverse * inverse * t * p1.x +
        3 * inverse * t * t * p2.x +
        t * t * t * p3.x,
      y: inverse * inverse * inverse * p0.y +
        3 * inverse * inverse * t * p1.y +
        3 * inverse * t * t * p2.y +
        t * t * t * p3.y
    };
  }

  function bezierTangent(p0, p1, p2, p3, t) {
    const inverse = 1 - t;
    return {
      x: 3 * inverse * inverse * (p1.x - p0.x) +
        6 * inverse * t * (p2.x - p1.x) +
        3 * t * t * (p3.x - p2.x),
      y: 3 * inverse * inverse * (p1.y - p0.y) +
        6 * inverse * t * (p2.y - p1.y) +
        3 * t * t * (p3.y - p2.y)
    };
  }

  function stemPathThrough(anchors) {
    let path = 'M ' + anchors[0].x.toFixed(2) + ' ' + anchors[0].y.toFixed(2);
    for (let index = 0; index < anchors.length - 1; index += 1) {
      const previous = anchors[Math.max(0, index - 1)];
      const start = anchors[index];
      const end = anchors[index + 1];
      const next = anchors[Math.min(anchors.length - 1, index + 2)];
      const controlOne = {
        x: start.x + (end.x - previous.x) / 6,
        y: start.y + (end.y - previous.y) / 6
      };
      const controlTwo = {
        x: end.x - (next.x - start.x) / 6,
        y: end.y - (next.y - start.y) / 6
      };
      path += ' C ' + controlOne.x.toFixed(2) + ' ' + controlOne.y.toFixed(2) +
        ' ' + controlTwo.x.toFixed(2) + ' ' + controlTwo.y.toFixed(2) +
        ' ' + end.x.toFixed(2) + ' ' + end.y.toFixed(2);
    }
    return path;
  }

  function addLeaf(parent, position, angle, shapeIndex, colorIndex, gradientId, leafIndex) {
    const form = shapes[shapeIndex % shapes.length];
    const scale = randomBetween(0.82, 1.12);
    const group = svgElement('g', {
      'class': 'vine-leaf',
      'transform': 'translate(' + position.x.toFixed(2) + ' ' + position.y.toFixed(2) +
        ') rotate(' + angle.toFixed(2) + ') scale(' + scale.toFixed(2) + ')'
    });
    const sway = svgElement('g', { 'class': 'vine-leaf__sway' });
    const tipAmplitude = randomBetween(1.5, 3.1);
    const tipDirection = leafIndex % 2 === 0 ? 1 : -1;
    sway.style.setProperty('--tip-from', (-tipAmplitude * tipDirection).toFixed(2) + 'deg');
    sway.style.setProperty('--tip-to', (tipAmplitude * tipDirection).toFixed(2) + 'deg');
    sway.style.setProperty('--tip-duration', randomBetween(3.8, 6.4).toFixed(2) + 's');
    sway.style.setProperty('--tip-delay', (-randomBetween(0, 6)).toFixed(2) + 's');

    const body = svgElement('path', {
      'class': 'vine-leaf__blade',
      d: form.path,
      fill: 'url(#' + gradientId + ')'
    });
    const vein = svgElement('path', {
      'class': 'vine-leaf__vein',
      d: 'M 1 0 C ' + (form.length * 0.32).toFixed(1) + ' -1 ' +
        (form.length * 0.67).toFixed(1) + ' -2 ' + (form.length - 2) + ' -3'
    });
    const sideVeins = svgElement('path', {
      'class': 'vine-leaf__side-veins',
      d: 'M 9 -1 L 6 -5 M 14 -2 L 11 -7 M 19 -2 L 16 2 M 23 -3 L 20 -7'
    });
    sway.append(body, vein, sideVeins);
    group.append(sway);
    parent.append(group);
  }

  function makeVine(side, layerId) {
    const vine = document.createElement('div');
    vine.className = 'leaf-vine leaf-vine--' + side;

    const svg = svgElement('svg', {
      'class': 'leaf-vine-art',
      viewBox: '0 0 180 900',
      preserveAspectRatio: 'none',
      'aria-hidden': 'true',
      focusable: 'false'
    });
    const defs = svgElement('defs');
    const prefix = layerId + '-' + side;
    const stemGradientId = prefix + '-stem';
    const gradients = palette.map(function (colors, index) {
      const id = prefix + '-leaf-' + index;
      addGradient(defs, id, colors);
      return id;
    });
    addGradient(defs, stemGradientId, {
      dark: '#334d37',
      mid: '#75895b',
      light: '#a6b184',
      deep: '#3b593e'
    });
    svg.append(defs);

    const phase = side === 'left' ? 0.35 : 1.18;
    const anchors = [{ x: 76, y: -72 }];
    const branchAnchors = [];
    for (let index = 0; index < branchCount; index += 1) {
      const y = 25 + index * 64;
      const x = 74 + Math.sin(index * 0.76 + phase) * 17 +
        Math.cos(index * 0.39 + phase) * 6;
      const anchor = { x: x, y: y };
      anchors.push(anchor);
      branchAnchors.push(anchor);
    }
    anchors.push({ x: side === 'left' ? 89 : 70, y: 936 });

    const trunk = stemPathThrough(anchors);
    svg.append(
      svgElement('path', {
        'class': 'leaf-vine__stem',
        d: trunk,
        stroke: 'url(#' + stemGradientId + ')'
      }),
      svgElement('path', {
        'class': 'leaf-vine__stem-highlight',
        d: trunk
      })
    );

    const plantAmplitude = randomBetween(0.45, 0.95);
    const plantDirection = side === 'left' ? 1 : -1;
    svg.style.setProperty('--plant-from', (-plantAmplitude * plantDirection).toFixed(2) + 'deg');
    svg.style.setProperty('--plant-to', (plantAmplitude * plantDirection).toFixed(2) + 'deg');
    svg.style.setProperty('--plant-duration', randomBetween(9.5, 13.5).toFixed(2) + 's');
    svg.style.setProperty('--plant-delay', (-randomBetween(0, 8)).toFixed(2) + 's');

    const leafAttachmentTs = [0.31, 0.64, 0.96];
    const leafOffsets = [-35, 31, -13];
    branchAnchors.forEach(function (anchor, index) {
      const direction = (index + (side === 'right' ? 1 : 0)) % 2 === 0 ? -1 : 1;
      const length = 54 + (index % 4) * 7;
      const endY = [-7, -2, 5, 8][index % 4];
      const p0 = { x: 0, y: 0 };
      const p1 = { x: direction * 22, y: -21 };
      const p2 = { x: direction * (length - 10), y: endY - 13 };
      const p3 = { x: direction * length, y: endY };
      const branchPath = 'M 0 0 C ' + p1.x + ' ' + p1.y + ' ' +
        p2.x + ' ' + p2.y + ' ' + p3.x + ' ' + p3.y;

      const assembly = svgElement('g', {
        'class': 'vine-branch-assembly',
        transform: 'translate(' + anchor.x.toFixed(2) + ' ' + anchor.y + ')'
      });
      const branch = svgElement('g', { 'class': 'vine-branch-wind' });
      const amplitude = randomBetween(0.8, 1.8);
      branch.style.setProperty('--branch-origin', direction > 0 ? '0% 84%' : '100% 84%');
      branch.style.setProperty('--branch-from', (-amplitude).toFixed(2) + 'deg');
      branch.style.setProperty('--branch-to', amplitude.toFixed(2) + 'deg');
      branch.style.setProperty('--branch-duration', randomBetween(5.2, 8.2).toFixed(2) + 's');
      branch.style.setProperty('--branch-delay', (-randomBetween(0, 7)).toFixed(2) + 's');
      branch.append(svgElement('path', {
        'class': 'leaf-vine__branch-stem',
        d: branchPath
      }));

      leafAttachmentTs.forEach(function (t, leafIndex) {
        const point = bezierPoint(p0, p1, p2, p3, t);
        const tangent = bezierTangent(p0, p1, p2, p3, t);
        const angle = Math.atan2(tangent.y, tangent.x) * 180 / Math.PI +
          leafOffsets[leafIndex];
        const paletteIndex = (index * 2 + leafIndex + (side === 'right' ? 2 : 0)) % palette.length;
        addLeaf(
          branch,
          point,
          angle,
          (index + leafIndex) % shapes.length,
          paletteIndex,
          gradients[paletteIndex],
          index * 3 + leafIndex + (side === 'right' ? 1 : 0)
        );
      });

      assembly.append(branch);
      svg.append(assembly);
    });

    vine.append(svg);
    return vine;
  }

  function makeFallingLeaf(index) {
    const leaf = document.createElement('span');
    leaf.className = 'leaf-fall';
    leaf.setAttribute('aria-hidden', 'true');
    leaf.append(document.createElement('i'));

    const starts = [
      { left: 4, top: 17 },
      { left: 96, top: 39 },
      { left: 9, top: 52 }
    ];
    const origin = starts[index];
    const direction = index % 2 === 0 ? 1 : -1;
    const rotation = randomBetween(130, 280) * direction;

    leaf.style.setProperty('--leaf-left', (origin.left + randomBetween(-1.3, 1.3)) + '%');
    leaf.style.setProperty('--leaf-start-y', (origin.top + randomBetween(-5, 5)) + 'vh');
    leaf.style.setProperty('--leaf-color', palette[index].mid);
    leaf.style.setProperty('--leaf-highlight', palette[index].light);
    leaf.style.setProperty('--leaf-deep', palette[index].dark);
    leaf.style.setProperty('--leaf-size', randomBetween(12, 17) + 'px');
    leaf.style.setProperty('--leaf-height', randomBetween(19, 26) + 'px');
    leaf.style.setProperty('--leaf-duration', randomBetween(34, 45).toFixed(2) + 's');
    leaf.style.setProperty('--leaf-delay', (index * 12 + randomBetween(1, 6)).toFixed(2) + 's');
    leaf.style.setProperty('--leaf-opacity', randomBetween(0.72, 0.9).toFixed(2));
    leaf.style.setProperty('--leaf-drift', (randomBetween(2.5, 5.5) * direction).toFixed(2) + 'vw');
    leaf.style.setProperty('--leaf-drift-mid', (randomBetween(-4, 4)).toFixed(2) + 'vw');
    leaf.style.setProperty('--leaf-drift-end', (randomBetween(-2.5, 2.5) * direction).toFixed(2) + 'vw');
    leaf.style.setProperty('--leaf-turn', rotation.toFixed(1) + 'deg');
    leaf.style.setProperty('--leaf-turn-mid', (-rotation * 0.52).toFixed(1) + 'deg');
    leaf.style.setProperty('--leaf-turn-end', (rotation + randomBetween(150, 260) * direction).toFixed(1) + 'deg');
    return leaf;
  }

  function createLayer(kind) {
    const layer = document.createElement('div');
    const layerId = 'rk-botanical-' + (++layerSequence);
    layer.className = 'leaf-layer leaf-layer--' + kind;
    layer.setAttribute('aria-hidden', 'true');

    for (let index = 0; index < 3; index += 1) {
      layer.append(makeFallingLeaf(index));
    }
    layer.append(makeVine('left', layerId), makeVine('right', layerId));
    return layer;
  }

  const page = document.querySelector('.page');
  const house = document.getElementById('rumah');
  if (page) page.prepend(createLayer('front'));
  if (house) house.prepend(createLayer('house'));

  RK.leaves = { createLayer: createLayer };
})(window);