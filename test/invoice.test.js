'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const invoice = require('../lib/invoice');
const pricing = require('../lib/pricing');

function line(id, name, hsn, price, qty, gstRate) {
  return { id, name, sku: 'SKU-' + id, hsn, price, qty, gstRate };
}

function assertCalculations(order, expectedInvoice, expectedCheckout) {
  assert.deepEqual(invoice.computeInvoiceFigures(order), expectedInvoice);
  assert.deepEqual(pricing.computeTotals(order.items, order.coupon), expectedCheckout);
}

test('CURRENT BEHAVIOUR: 5% and 12% items without coupon (#1001 model)', function () {
  const order = {
    items: [
      line(1, 'Rice', '1006', 640, 1, 5),
      line(6, 'Ghee', '0405', 450, 1, 12)
    ],
    coupon: ''
  };

  assertCalculations(order,
    {
      subtotal: 1090,
      discount: 0,
      tax: 86,
      cgst: 43,
      sgst: 43,
      total: 1176,
      rows: [
        { name: 'Rice', sku: 'SKU-1', hsn: '1006', qty: 1, price: 640, gstPercent: 5, line: 640, lineTax: 32 },
        { name: 'Ghee', sku: 'SKU-6', hsn: '0405', qty: 1, price: 450, gstPercent: 12, line: 450, lineTax: 54 }
      ]
    },
    {
      subtotal: 1090,
      discount: 0,
      taxable: 1090,
      tax: 86,
      cgst: 43,
      sgst: 43,
      total: 1176,
      lines: [
        { id: 1, name: 'Rice', hsn: '1006', gstPercent: 5, gross: 640, discount: 0, taxable: 640, tax: 32, net: 672 },
        { id: 6, name: 'Ghee', hsn: '0405', gstPercent: 12, gross: 450, discount: 0, taxable: 450, tax: 54, net: 504 }
      ]
    }
  );
});

test('CURRENT BEHAVIOUR: SAVE10 on #1002 model uses capped checkout discount before tax', function () {
  const order = {
    items: [
      line(1, 'Rice', '1006', 640, 1, 5),
      line(4, 'Sunflower Oil', '1512', 190, 2, 5)
    ],
    coupon: 'SAVE10'
  };

  assertCalculations(order,
    {
      subtotal: 1020,
      discount: 102,
      tax: 45.9,
      cgst: 22.95,
      sgst: 22.95,
      total: 963.9,
      rows: [
        { name: 'Rice', sku: 'SKU-1', hsn: '1006', qty: 1, price: 640, gstPercent: 5, line: 640, lineTax: 28.8 },
        { name: 'Sunflower Oil', sku: 'SKU-4', hsn: '1512', qty: 2, price: 190, gstPercent: 5, line: 380, lineTax: 17.1 }
      ]
    },
    {
      subtotal: 1020,
      discount: 102,
      taxable: 918,
      tax: 45.9,
      cgst: 22.95,
      sgst: 22.95,
      total: 963.9,
      lines: [
        { id: 1, name: 'Rice', hsn: '1006', gstPercent: 5, gross: 640, discount: 64, taxable: 576, tax: 28.8, net: 604.8 },
        { id: 4, name: 'Sunflower Oil', hsn: '1512', gstPercent: 5, gross: 380, discount: 38, taxable: 342, tax: 17.1, net: 359.1 }
      ]
    }
  );
});

test('CURRENT BEHAVIOUR: SAVE10 on ₹2,240 model uses the ₹150 cap and pre-tax GST', function () {
  const order = {
    items: [line(5, 'Groundnut Oil', '1508', 1120, 2, 5)],
    coupon: 'SAVE10'
  };

  assertCalculations(order,
    {
      subtotal: 2240,
      discount: 150,
      tax: 104.5,
      cgst: 52.25,
      sgst: 52.25,
      total: 2194.5,
      rows: [
        { name: 'Groundnut Oil', sku: 'SKU-5', hsn: '1508', qty: 2, price: 1120, gstPercent: 5, line: 2240, lineTax: 104.5 }
      ]
    },
    {
      subtotal: 2240,
      discount: 150,
      taxable: 2090,
      tax: 104.5,
      cgst: 52.25,
      sgst: 52.25,
      total: 2194.5,
      lines: [
        { id: 5, name: 'Groundnut Oil', hsn: '1508', gstPercent: 5, gross: 2240, discount: 150, taxable: 2090, tax: 104.5, net: 2194.5 }
      ]
    }
  );
});

test('CURRENT BEHAVIOUR: all 18% items without coupon (#1008 model)', function () {
  const order = {
    items: [
      line(8, 'Tea', '0902', 140, 1, 18),
      line(12, 'Sherbet', '2106', 180, 2, 18)
    ],
    coupon: ''
  };

  assertCalculations(order,
    {
      subtotal: 500,
      discount: 0,
      tax: 90,
      cgst: 45,
      sgst: 45,
      total: 590,
      rows: [
        { name: 'Tea', sku: 'SKU-8', hsn: '0902', qty: 1, price: 140, gstPercent: 18, line: 140, lineTax: 25.2 },
        { name: 'Sherbet', sku: 'SKU-12', hsn: '2106', qty: 2, price: 180, gstPercent: 18, line: 360, lineTax: 64.8 }
      ]
    },
    {
      subtotal: 500,
      discount: 0,
      taxable: 500,
      tax: 90,
      cgst: 45,
      sgst: 45,
      total: 590,
      lines: [
        { id: 8, name: 'Tea', hsn: '0902', gstPercent: 18, gross: 140, discount: 0, taxable: 140, tax: 25.2, net: 165.2 },
        { id: 12, name: 'Sherbet', hsn: '2106', gstPercent: 18, gross: 360, discount: 0, taxable: 360, tax: 64.8, net: 424.8 }
      ]
    }
  );
});

test('invoice matches checkout for HSN slab and capped coupon discount', function () {
  const order = {
    items: [
      { id: 5, name: 'Groundnut Oil', sku: 'OIL-002', hsn: '1508', price: 1120, qty: 2 }
    ],
    coupon: 'SAVE10'
  };
  const checkout = pricing.computeTotals(order.items, order.coupon);
  const figures = invoice.computeInvoiceFigures(order);

  assert.deepEqual({
    subtotal: figures.subtotal,
    discount: figures.discount,
    tax: figures.tax,
    cgst: figures.cgst,
    sgst: figures.sgst,
    total: figures.total,
    rows: figures.rows.map(function (row) {
      return {
        gstPercent: row.gstPercent,
        gross: row.line,
        tax: row.lineTax
      };
    })
  }, {
    subtotal: checkout.subtotal,
    discount: checkout.discount,
    tax: checkout.tax,
    cgst: checkout.cgst,
    sgst: checkout.sgst,
    total: checkout.total,
    rows: checkout.lines.map(function (row) {
      return {
        gstPercent: row.gstPercent,
        gross: row.gross,
        tax: row.tax
      };
    })
  });
});
