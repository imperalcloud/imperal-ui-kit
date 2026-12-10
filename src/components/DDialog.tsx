'use client';

import React from 'react';
import type { UIComponent } from '../types';
import { DModal } from './DModal';

/**
 * Legacy alias for DModal (SDK `ui.Dialog` -> `ui.Modal`).
 * Keeps full backward compatibility with all Dialog props while inheriting
 * Modal sizing, subtitle, dismissible, and blank-button footer behaviour.
 */
export const DDialog: UIComponent = (props) => <DModal {...props} />;
