import assert from 'node:assert/strict';
import test from 'node:test';
import {
  APPAREL_MATERIAL_SPECS,
  calculateSignageExportPixels,
  DEFAULT_GARMENT_SIZE_MATRIX,
  formatCmDimensions,
  updateGarmentSizeRow,
} from './studioSpecs';

test('DEFAULT_GARMENT_SIZE_MATRIX provides full XS through 3XL progressive sizing', () => {
  assert.equal(DEFAULT_GARMENT_SIZE_MATRIX.length, 7);
  assert.equal(DEFAULT_GARMENT_SIZE_MATRIX[0].size, 'XS');
  assert.equal(DEFAULT_GARMENT_SIZE_MATRIX[6].size, '3XL');
  for (let i = 1; i < DEFAULT_GARMENT_SIZE_MATRIX.length; i++) {
    assert.ok(
      DEFAULT_GARMENT_SIZE_MATRIX[i].chestCm > DEFAULT_GARMENT_SIZE_MATRIX[i - 1].chestCm
    );
  }
});

test('updateGarmentSizeRow immutably updates chest and clamps crest size safely', () => {
  const updated = updateGarmentSizeRow(DEFAULT_GARMENT_SIZE_MATRIX, 2, 'chestCm', '55.5');
  assert.equal(updated[2].chestCm, 55.5);
  assert.equal(DEFAULT_GARMENT_SIZE_MATRIX[2].chestCm, 53);

  const clampedCrest = updateGarmentSizeRow(DEFAULT_GARMENT_SIZE_MATRIX, 0, 'crestCm', 999);
  assert.equal(clampedCrest[0].crestCm, 20);

  const ignoredNaN = updateGarmentSizeRow(DEFAULT_GARMENT_SIZE_MATRIX, 0, 'lengthCm', 'abc');
  assert.equal(ignoredNaN[0].lengthCm, DEFAULT_GARMENT_SIZE_MATRIX[0].lengthCm);
});

test('calculateSignageExportPixels keeps banner proportions and respects max 3200px bounds', () => {
  const backdrop = calculateSignageExportPixels(300, 220, 2400);
  assert.equal(backdrop.widthPx, 2400);
  assert.equal(backdrop.heightPx, 1760);

  const tallRollup = calculateSignageExportPixels(85, 200, 2400);
  assert.equal(tallRollup.heightPx, 3200);
  assert.equal(tallRollup.widthPx, 1360);

  const wideDoor = calculateSignageExportPixels(30, 12, 1500);
  assert.equal(wideDoor.widthPx, 1500);
  assert.equal(wideDoor.heightPx, 600);
});

test('APPAREL_MATERIAL_SPECS and formatCmDimensions provide valid procurement metadata', () => {
  assert.ok(APPAREL_MATERIAL_SPECS.length >= 6);
  for (const spec of APPAREL_MATERIAL_SPECS) {
    assert.ok(spec.fabricName.length > 0);
    assert.ok(spec.gsmWeight.includes('GSM'));
  }
  assert.equal(formatCmDimensions(85.2, 200.4), '85 × 200 سم');
});
