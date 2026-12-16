import {
  $,
  component$,
  getPlatform,
  type PropsOf,
  type Signal,
  Slot,
  useComputed$,
  useContext,
  useContextProvider,
  useSignal,
  useTask$,
} from '@builder.io/qwik';
import { dataAttr } from '@leve-ui/utils';
import {
  onTreeViewItemAvailabilityChanged,
  onTreeViewItemRegistered,
  ROOT_SELECTOR,
  scheduleSortTreeViewItems,
  setTreeTabStop,
  syncTreeViewTabStop,
  treeViewContextId,
  treeViewGroupContextId,
  treeViewItemContextId,
} from './tree-view-context';

export type TreeViewItemProps = Omit<PropsOf<'li'>, 'value'> & {
  /** A unique value that identifies this tree item. */
  value: string;
  /**
   * Whether this item is a branch node that can be expanded or collapsed.
   * Set `true` on items that contain a nested `TreeView.Group`.
   * @default false
   */
  branch?: boolean;
  /**
   * Disables this item and any nested items inside it.
   * @default false
   */
  disabled?: boolean;
  /** The text used by typeahead when the item's text content is not suitable. */
  textValue?: string;
  /** Overrides `aria-level` for this item. Derived from nesting depth (`1` at the root level) by default. */
  level?: number;
  /** Sets `aria-setsize` for this item when rendering a flat or virtualized structure. */
  setsize?: number;
  /** Sets `aria-posinset` for this item when rendering a flat or virtualized structure. */
  posinset?: number;
};

/**
 * An individual node (`<li role="treeitem">`) inside a `TreeView`.
 *
 * Manages roving `tabIndex`, selection (`aria-selected`), branch expansion (`aria-expanded`),
 * and nesting depth (`aria-level` and `data-depth`).
 */
export const TreeViewItem = component$<TreeViewItemProps>((props) => {
  const {
    value: _value,
    branch: _branch,
    disabled: _disabled,
    textValue: _textValue,
    level: _level,
    setsize: _setsize,
    posinset: _posinset,
    onFocus$,
    ref: _ref,
    ...restProps
  } = props;

  const rootContext = useContext(treeViewContextId);
  const groupContext = useContext(treeViewGroupContextId, null);

  const internalRef = useSignal<HTMLLIElement>();
  const itemRef = (props.ref as Signal<HTMLLIElement | undefined> | undefined) ?? internalRef;

  const depthSignal = useComputed$(() => (groupContext ? groupContext.depth.value : 0));
  const isVisibleSignal = useComputed$(() => (groupContext ? groupContext.visible.value : true));
  const isBranchSignal = useComputed$(() => Boolean(props.branch));
  const isDisabledSignal = useComputed$(
    () =>
      Boolean(props.disabled) ||
      Boolean(rootContext.disabled.value) ||
      Boolean(groupContext?.disabled.value),
  );
  const isSelectedSignal = useComputed$(() =>
    rootContext.selectedValues.value.includes(props.value),
  );
  const isExpandedSignal = useComputed$(
    () => isBranchSignal.value && rootContext.expandedValues.value.includes(props.value),
  );

  useTask$(({ track, cleanup }) => {
    const val = track(() => props.value);
    const disabled = isDisabledSignal.value;
    const visible = isVisibleSignal.value;

    const existing = rootContext.items.find((item) => item.value === val);
    if (existing) {
      existing.disabled = disabled;
      existing.visible = visible;
      syncTreeViewTabStop(rootContext);
    } else {
      rootContext.items.push({ value: val, disabled, visible });
      onTreeViewItemRegistered(rootContext, val, visible && !disabled);
    }

    // Keep SSR-rendered item registrations intact until client unmount (same pattern as Tabs/Toolbar)
    if (!getPlatform().isServer) {
      scheduleSortTreeViewItems(rootContext, itemRef.value, () => itemRef.value);
      cleanup(() => {
        const index = rootContext.items.findIndex((item) => item.value === val);
        if (index !== -1) {
          rootContext.items.splice(index, 1);
          syncTreeViewTabStop(rootContext);
        }
      });
    }
  });

  useTask$(({ track }) => {
    const disabled = track(() => isDisabledSignal.value);
    const visible = track(() => isVisibleSignal.value);
    const val = props.value;

    const existing = rootContext.items.find((item) => item.value === val);
    if (existing && (existing.disabled !== disabled || existing.visible !== visible)) {
      existing.disabled = disabled;
      existing.visible = visible;
      onTreeViewItemAvailabilityChanged(rootContext, val, visible && !disabled);
    }
  });

  const tabIndexSignal = useComputed$(() => {
    if (isDisabledSignal.value || !isVisibleSignal.value) return -1;
    return rootContext.tabStopValue.value === props.value ? 0 : -1;
  });

  useContextProvider(treeViewItemContextId, {
    value: props.value,
    branch: isBranchSignal,
    expanded: isExpandedSignal,
    selected: isSelectedSignal,
    disabled: isDisabledSignal,
    visible: isVisibleSignal,
    depth: depthSignal,
  });

  const handleFocus$ = $((_event: FocusEvent, element: HTMLLIElement) => {
    if (isDisabledSignal.value || element.ownerDocument.activeElement !== element) return;
    if (rootContext.focusedValue.value === props.value && element.tabIndex === 0) return;
    rootContext.focusedValue.value = props.value;
    const root = element.closest(ROOT_SELECTOR);
    if (root) {
      setTreeTabStop(root, element);
    }
  });

  const isBranch = isBranchSignal.value;
  const isExpanded = isExpandedSignal.value;
  const isSelected = isSelectedSignal.value;
  const isDisabled = isDisabledSignal.value;
  const depth = depthSignal.value;
  const state = isBranch ? (isExpanded ? 'open' : 'closed') : isSelected ? 'checked' : 'unchecked';

  return (
    <li
      {...restProps}
      ref={itemRef}
      role="treeitem"
      aria-expanded={isBranch ? (isExpanded ? 'true' : 'false') : undefined}
      aria-selected={isSelected ? 'true' : 'false'}
      aria-level={props.level ?? props['aria-level'] ?? depth + 1}
      aria-setsize={props.setsize ?? props['aria-setsize']}
      aria-posinset={props.posinset ?? props['aria-posinset']}
      aria-disabled={isDisabled ? 'true' : undefined}
      tabIndex={tabIndexSignal.value}
      onFocus$={[handleFocus$, onFocus$]}
      data-leve-tree-view-item=""
      data-value={props.value}
      data-text-value={props.textValue}
      data-state={state}
      data-selected={dataAttr(isSelected)}
      data-branch={dataAttr(isBranch)}
      data-disabled={dataAttr(isDisabled)}
      data-depth={depth}
    >
      <Slot />
    </li>
  );
});
