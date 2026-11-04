const { readFileSync } = require('fs');

// item          { id, done }
// pending entry { id, was }  // done before the first unconfirmed toggle on that id
// state         { loading, error, lastRequestId, items, pending }
//
// action        { type: 'FETCH' }
//               { type: 'RESOLVE', requestId, items }
//               { type: 'REJECT', requestId, message }
//               { type: 'TOGGLE', id }
//               { type: 'CONFIRM', id }
//               { type: 'ROLLBACK', id }

const initialState = {
  loading: false,
  error: null,
  lastRequestId: 0,
  items: [],
  pending: [],
};

function reduce(state, action) {
  switch (action.type) {
    case 'FETCH':
      return {
        ...state,
        lastRequestId: state.lastRequestId + 1,
        loading: true,
        error: null,
      };

    case 'RESOLVE':
      if (action.requestId !== state.lastRequestId) {
        return state;
      }
      return {
        ...state,
        loading: false,
        error: null,
        items: action.items,
        pending: [],
      };

    case 'REJECT':
      if (action.requestId !== state.lastRequestId) {
        return state;
      }
      return {
        ...state,
        loading: false,
        error: action.message,
      };

    case 'TOGGLE': {
      const item = state.items.find((it) => it.id === action.id);
      if (!item) {
        return state;
      }

      const alreadyPending = state.pending.some((p) => p.id === action.id);
      return {
        ...state,
        items: state.items.map((it) =>
          it.id === action.id ? { ...it, done: !it.done } : it
        ),
        pending: alreadyPending
          ? state.pending
          : [...state.pending, { id: action.id, was: item.done }],
      };
    }

    case 'CONFIRM': {
      if (!state.pending.some((p) => p.id === action.id)) {
        return state;
      }
      return {
        ...state,
        pending: state.pending.filter((p) => p.id !== action.id),
      };
    }

    case 'ROLLBACK': {
      const entry = state.pending.find((p) => p.id === action.id);
      if (!entry) {
        return state;
      }
      return {
        ...state,
        items: state.items.map((it) =>
          it.id === action.id ? { ...it, done: entry.was } : it
        ),
        pending: state.pending.filter((p) => p.id !== action.id),
      };
    }

    default:
      return state;
  }
}



module.exports = { initialState, reduce };
