import { createAsyncThunk, createSlice, isAnyOf } from '@reduxjs/toolkit';
import { errorMessage, userAPI } from '../../services/api';

function authenticate(request) {
  return async (credentials, { rejectWithValue }) => {
    try {
      const { data } = await request(credentials);
      if (!data.token || !data.user) return rejectWithValue(data.message || 'Sign-in was unsuccessful');
      localStorage.setItem('token', data.token);
      return data.user;
    } catch (error) {
      return rejectWithValue(errorMessage(error, 'Could not connect. Please try again.'));
    }
  };
}

export const loginUser = createAsyncThunk('auth/login', authenticate(userAPI.login));
export const registerUser = createAsyncThunk('auth/register', authenticate(userAPI.register));
export const restoreSession = createAsyncThunk('auth/restore', async (_, { rejectWithValue }) => {
  if (!localStorage.getItem('token')) return null;
  try {
    const { data } = await userAPI.getUserData();
    return data.user ?? null;
  } catch (error) {
    if (error.response?.status === 401) localStorage.removeItem('token');
    return rejectWithValue(errorMessage(error, 'Could not restore your session.'));
  }
}, {
  condition: (_, { getState }) => !getState().auth.restoring,
});

const auth = createSlice({
  name: 'auth',
  initialState: { user: null, initialized: false, restoring: false, loading: false, error: '' },
  reducers: {
    clearAuthError: state => { state.error = ''; },
    signedOut: state => {
      state.user = null;
      state.restoring = false;
      state.error = '';
      state.initialized = true;
      state.restoreId = null;
    },
    profileUpdated: (state, action) => {
      if (state.user) Object.assign(state.user, action.payload);
    },
  },
  extraReducers: builder => {
    builder
      .addCase(restoreSession.pending, (state, action) => {
        state.restoring = true;
        state.restoreId = action.meta.requestId;
      })
      .addCase(restoreSession.fulfilled, (state, action) => {
        if (state.restoreId !== action.meta.requestId) return;
        state.user = action.payload;
        state.restoring = false;
        state.initialized = true;
      })
      .addCase(restoreSession.rejected, (state, action) => {
        if (state.restoreId !== action.meta.requestId) return;
        state.restoring = false;
        state.initialized = true;
      })
      .addMatcher(isAnyOf(loginUser.pending, registerUser.pending), state => {
        state.loading = true;
        state.error = '';
        state.restoreId = null;
        state.restoring = false;
      })
      .addMatcher(isAnyOf(loginUser.fulfilled, registerUser.fulfilled), (state, action) => {
        state.user = action.payload;
        state.loading = false;
        state.initialized = true;
      })
      .addMatcher(isAnyOf(loginUser.rejected, registerUser.rejected), (state, action) => {
        state.loading = false;
        state.error = action.payload;
        state.initialized = true;
      });
  },
});

export const { clearAuthError, profileUpdated } = auth.actions;
export const logout = () => dispatch => {
  localStorage.removeItem('token');
  dispatch(auth.actions.signedOut());
};
export default auth.reducer;
