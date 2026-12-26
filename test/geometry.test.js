import test from 'node:test';
import assert from 'node:assert/strict';
import {validShape, parseShape, wallParts, edges, RECT, CORNER, toPixels, titleBox}
    from '../widgets/vis-2-widgets-smartrooms/geometry.js';

test('rectangle, L and reversed winding', () => {
    for (const shape of [RECT, CORNER, [...CORNER].reverse()]) {
        assert.equal(validShape(shape), true);
        assert.deepEqual(parseShape(JSON.stringify(shape)), shape);
    }
});
test('reject invalid, self-intersecting, doubled and out-of-range points', () => {
    for (const shape of [[], null, 'x', [[0,0],[1,1]], [[0,0],[80,80],[0,85],[90,0]],
        [[0,0],[44,0],[4,0],[50,100]], [[0,0],[100,0],[100,0],[10,10]], [[-1,2],...RECT], [[NaN,0],...RECT]]) {
        assert.equal(validShape(shape),false);
        assert.equal(parseShape(JSON.stringify(shape)),RECT);
    }
    assert.equal(parseShape('['), RECT);
});
const room = (left,top,width,height,p=RECT) => edges(toPixels(p,{left,top,width,height}));
test('partition, no shared walls through overlay, tolerance for subpixel view scaling', () => {
    const right = room(0,0,120,100)[1];
    assert.deepEqual(wallParts(right,room(120,0,60,100)),[[0,1,true]]);
    assert.deepEqual(wallParts(right,room(120.5,0,60,100,[...RECT].reverse())),[[0,1,true]]);
    assert.deepEqual(wallParts(right,room(121,0,60,100)),[[0,1,false]]);
    assert.deepEqual(wallParts(right,room(0,0,120,100)),[[0,1,false]]);
});
test('T junctions with a gap and overlapping bounds', () => {
    const neighbours = [...room(100,50,100,40), ...room(100,-10,50,40), ...room(100,85,40,40)];
    assert.deepEqual(wallParts(room(0,0,100,100)[1],neighbours),
        [[0,0.3,true],[0.3,0.5,false],[0.5,0.9,true],[0.9,1,true]]);
});
test('sloped wall can be partially shared', () => {
    const side = edges([[0,0],[80,80],[0,90]])[0];
    const other = edges([[60,60],[20,20],[60,20]]);
    const [a,b,c]=wallParts(side,other);
    assert.ok(Math.abs(a[1]-0.25)<1e-8 && b[2] && Math.abs(c[0]-0.75)<1e-8);
});
test('title stays in the wider leg and away from the missing corner', () => {
    const box = titleBox(CORNER,180,145,32);
    assert.ok(box.width>155 && box.top+32<75);
    const flipped = titleBox(CORNER.map(([x,y])=>[x,100-y]),180,145,32);
    assert.ok(flipped.width>155 && flipped.top>=69);
});
