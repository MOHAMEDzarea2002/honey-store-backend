// orderService.js

// import the firebase config
const { db } = require('../config//firebase')

// import the FieldValue from firebase-admin/firestore
const { FieldValue } = require('firebase-admin/firestore');

// counter document that holds the last order number
const COUNTER_DOC = 'orders';

// error with the status the controller should send back
const orderError = (message, status = 400) => {
  const error = new Error(message);
  error.status = status;
  return error;
};

// read a stock value as a number, null means the stock is not tracked
const getStock = (value) => {
  if (value === null || value === undefined || value === '') return null;
  const stock = Number(value);
  return Number.isNaN(stock) ? null : stock;
};

// create a new order and take its quantity out of the stock
const createOrder = async (orderData) => {
  const items = Array.isArray(orderData.product) ? orderData.product : [];

  // one transaction for the stock check, the stock update and the order
  return db.runTransaction(async (transaction) => {
    // read the products of the order
    const productRefs = items.map((item) => {
      if (!item || !item.id) {
        throw orderError('Invalid product id');
      }
      return db.collection('products').doc(item.id);
    });

    const productDocs = await Promise.all(
      productRefs.map((productRef) => transaction.get(productRef))
    );

    // check the stock of every product before anything is written
    const stockUpdates = [];

    productDocs.forEach((productDoc, index) => {
      const item = items[index];

      if (!productDoc.exists) {
        throw orderError(`Product not found: ${item.name || item.id}`, 404);
      }

      const quantity = Number(item.quantity) || 1;

      if (quantity < 1) {
        throw orderError(`Invalid quantity for ${productDoc.get('name')}`);
      }

      const stock = getStock(productDoc.get('stock'));

      // stock not tracked on this product, nothing to take out
      if (stock === null) return;

      if (stock < quantity) {
        throw orderError(`Insufficient stock for ${productDoc.get('name')}`);
      }

      stockUpdates.push({ ref: productRefs[index], stock: stock - quantity });
    });

    // next order number
    const counterRef = db.collection('counters').doc(COUNTER_DOC);
    const counterDoc = await transaction.get(counterRef);
    const lastNumber = counterDoc.exists ? Number(counterDoc.get('value')) : 1000;
    const orderNumber = (Number.isNaN(lastNumber) ? 1000 : lastNumber) + 1;

    const orderRef = db.collection('orders').doc();

    // write the new stock
    stockUpdates.forEach((update) => {
      transaction.update(update.ref, { stock: update.stock });
    });

    transaction.set(counterRef, { value: orderNumber }, { merge: true });

    // create a new order in the orders collection
    transaction.set(orderRef, {
      ...orderData,
      orderNumber,
      status: "Pending",
      createdAt: FieldValue.serverTimestamp(),
    });

    // return the order id and number
    return {
      id: orderRef.id,
      orderNumber,
    };
  });
}

// get all orders with optional status filter, limit, cursor, and search
const getAllOrders = async ({ status, limit = 10, cursor, search }) => {

  let query = db.collection('orders').orderBy('createdAt', 'desc');

  // Search
  if (search) {
    query = query
      .where('name', '>=', search)
      .where('name', '<=', search + '\uf8ff')
      .orderBy('name');
  }

  if (status) {
    query = query.where('status', '==', status);
  }
  // Cursor Pagination
  if (cursor) {
    query = query.startAfter(new Date(cursor));
  }
  query = query.limit(Number(limit));

  const snapshot = await query.get();

  const orders = snapshot.docs.map((doc) => ({
    id: doc.id,
    ...doc.data(),
  }));

  const lastDoc = snapshot.docs[snapshot.docs.length - 1];

  return {
    orders,
    nextCursor: lastDoc ? lastDoc.get('createdAt').toDate().toISOString() : null,
  };
};;

// get order by id
const getOrderById = async (id) => {
  const order = await db.collection('orders').doc(id).get();
// check if the order exists
  if (!order.exists) {
    throw new Error('Order not found');
  }
  return {
    id: order.id,
    ...order.data(),
  };
};

// update order by id
const updateOrderById = async (id, status) => {

  // get the order reference
  const orderRef = await db.collection('orders').doc(id);

  // update the order status
  await orderRef.update({ status });

// get the updated order
  const updatedOrder = await orderRef.get();
  // check if the order exists
  return {
    id: updatedOrder.id,
    ...updatedOrder.data(),
  };
};

// delete order by id
const deleteOrder = async (id) => {
  const orderRef = await db.collection('orders').doc(id).delete();
  return orderRef;

}

// export the functions
module.exports = {
  createOrder,
  getAllOrders,
  getOrderById,
  updateOrderById,
  deleteOrder,
};
