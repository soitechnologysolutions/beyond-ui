import * as React from "react";
import { useState, useMemo, useCallback } from "react";
import { 
  ChevronUp, 
  ChevronDown, 
  Search, 
  Filter, 
  ChevronLeft, 
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  MoreHorizontal,
  Check,
  Minus
} from "lucide-react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "../../utils/cn";
import { Button } from "../Button";
import { Input } from "../Input";
import { Checkbox } from "../Checkbox";
import { Badge } from "../Badge";
import { Spinner } from "../Spinner";
import { Skeleton } from "../Skeleton";
import { Card, CardContent } from "../Card";
import { useBreakpoint } from "../../hooks/useBreakpoint";
import { Select } from "../Select";
import type {
  DataTableProps,
  Column,
  FilterValue,
  SortConfig,
  PaginationConfig,
  RowSelection
} from "./DataTable.types";

const tableVariants = cva(
  "w-full border-collapse bg-white dark:bg-gray-900",
  {
    variants: {
      size: {
        small: "text-xs",
        middle: "text-sm",
        large: "text-base",
      },
      bordered: {
        true: "border border-gray-200 dark:border-gray-800",
        false: "",
      },
    },
    defaultVariants: {
      size: "middle",
      bordered: false,
    },
  }
);

const cellVariants = cva(
  "border-b border-gray-200 dark:border-gray-800 transition-colors",
  {
    variants: {
      size: {
        small: "px-2 py-1",
        middle: "px-4 py-3",
        large: "px-6 py-4",
      },
      align: {
        left: "text-left",
        center: "text-center",
        right: "text-right",
      },
      type: {
        header: "bg-gray-50 dark:bg-gray-800/50 font-semibold text-gray-900 dark:text-gray-100 border-b-2 border-gray-200 dark:border-gray-800",
        body: "text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800/50",
      },
    },
    defaultVariants: {
      size: "middle",
      align: "left",
      type: "body",
    },
  }
);

// Filter component for individual columns
const ColumnFilter = <T extends Record<string, any>>({
  column,
  value,
  onChange,
}: {
  column: Column<T>;
  value: any;
  onChange: (value: any) => void;
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [tempValue, setTempValue] = useState(value || '');

  const handleApply = () => {
    onChange(tempValue);
    setIsOpen(false);
  };

  const handleClear = () => {
    setTempValue('');
    onChange('');
    setIsOpen(false);
  };

  if (!column.filterable) return null;

  return (
    <div className="relative inline-block">
      <Button
        variant="ghost"
        size="sm"
        onClick={() => setIsOpen(!isOpen)}
        className={cn(
          "p-1 h-6 w-6",
          value && "text-primary-600"
        )}
      >
        <Filter className="h-3 w-3" />
      </Button>
      
      {isOpen && (
        <>
          <div 
            className="fixed inset-0 z-10" 
            onClick={() => setIsOpen(false)}
          />
          <div className="absolute top-full left-0 z-20 mt-1 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-lg shadow-lg p-3 min-w-[200px]">
            {column.filterType === 'select' && column.filterOptions ? (
              <div className="space-y-2">
                {column.filterOptions.map((option) => (
                  <label key={option.value} className="flex items-center space-x-2">
                    <Checkbox
                      checked={tempValue === option.value}
                      onChange={() => setTempValue(
                        tempValue === option.value ? '' : option.value
                      )}
                    />
                    <span className="text-sm dark:text-gray-300">{option.label}</span>
                  </label>
                ))}
              </div>
            ) : (
              <Input
                placeholder={`Filter ${column.title}`}
                value={tempValue}
                onChange={(e) => setTempValue(e.target.value)}
                className="mb-2"
              />
            )}
            
            <div className="flex justify-end space-x-2 mt-3">
              <Button variant="ghost" size="sm" onClick={handleClear}>
                Clear
              </Button>
              <Button variant="primary" size="sm" onClick={handleApply}>
                Apply
              </Button>
            </div>
          </div>
        </>
      )}
    </div>
  );
};

// Pagination component (mobile-first responsive)
const TablePagination: React.FC<{
  pagination: PaginationConfig;
  onChange: (page: number, pageSize: number) => void;
}> = ({ pagination, onChange }) => {
  const { current = 1, pageSize = 10, total = 0, showSizeChanger = true, pageSizeOptions = [10, 20, 50, 100] } = pagination;
  const { isBelow } = useBreakpoint();
  const isSmallScreen = isBelow('sm');
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const startRecord = total === 0 ? 0 : (current - 1) * pageSize + 1;
  const endRecord = Math.min(current * pageSize, total);

  const getPageNumbers = () => {
    const pages = [];
    const maxVisible = isSmallScreen ? 3 : 5;
    const halfWindow = Math.floor(maxVisible / 2);

    if (totalPages <= maxVisible) {
      for (let i = 1; i <= totalPages; i++) {
        pages.push(i);
      }
    } else {
      let start = Math.max(1, current - halfWindow);
      let end = Math.min(totalPages, start + maxVisible - 1);
      if (end - start + 1 < maxVisible) {
        start = Math.max(1, end - maxVisible + 1);
      }

      for (let i = start; i <= end; i++) {
        pages.push(i);
      }
    }

    return pages;
  };

  const effectivePageSizeOptions = [...pageSizeOptions];
  if (!effectivePageSizeOptions.includes(pageSize)) {
    effectivePageSizeOptions.push(pageSize);
    effectivePageSizeOptions.sort((a, b) => a - b);
  }

  const selectOptions = effectivePageSizeOptions.map(size => ({
    label: String(size),
    value: String(size),
  }));

  return (
    <div className="w-full max-w-full overflow-hidden flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between px-3 py-3 sm:px-4 bg-white dark:bg-gray-900 border-t border-gray-200 dark:border-gray-800">
      <div className="flex flex-wrap items-center justify-between sm:justify-start gap-2 sm:gap-4 w-full sm:w-auto min-w-0">
        <span className="text-xs sm:text-sm text-gray-700 dark:text-gray-300 truncate">
          Showing {startRecord} to {endRecord} of {total} results
        </span>

        {showSizeChanger && (
          <div className="flex items-center gap-1.5 shrink-0">
            <span className="text-xs sm:text-sm text-gray-700 dark:text-gray-300">Show</span>
            <Select
              options={selectOptions}
              value={String(pageSize)}
              onChange={e => onChange(1, Number(e.target.value))}
              variant="default"
              selectSize="sm"
              className="w-16 sm:w-20 min-w-[4rem]"
              aria-label="Select number of items per page"
            />
            <span className="hidden sm:inline text-xs sm:text-sm text-gray-700 dark:text-gray-300 whitespace-nowrap">per page</span>
          </div>
        )}
      </div>

      <div className="flex flex-wrap items-center justify-center sm:justify-end gap-1 w-full sm:w-auto max-w-full">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => onChange(1, pageSize)}
          disabled={current === 1}
          className="h-8 w-8 p-0 shrink-0"
          aria-label="First page"
        >
          <ChevronsLeft className="h-4 w-4" />
        </Button>

        <Button
          variant="ghost"
          size="sm"
          onClick={() => onChange(current - 1, pageSize)}
          disabled={current === 1}
          className="h-8 w-8 p-0 shrink-0"
          aria-label="Previous page"
        >
          <ChevronLeft className="h-4 w-4" />
        </Button>

        {getPageNumbers().map(page => (
          <Button
            key={page}
            variant={current === page ? "primary" : "ghost"}
            size="sm"
            onClick={() => onChange(page, pageSize)}
            className="h-8 min-w-[2rem] px-2 text-xs sm:text-sm shrink-0"
            aria-label={`Go to page ${page}`}
          >
            {page}
          </Button>
        ))}

        <Button
          variant="ghost"
          size="sm"
          onClick={() => onChange(current + 1, pageSize)}
          disabled={current === totalPages}
          className="h-8 w-8 p-0 shrink-0"
          aria-label="Next page"
        >
          <ChevronRight className="h-4 w-4" />
        </Button>

        <Button
          variant="ghost"
          size="sm"
          onClick={() => onChange(totalPages, pageSize)}
          disabled={current === totalPages}
          className="h-8 w-8 p-0 shrink-0"
          aria-label="Last page"
        >
          <ChevronsRight className="h-4 w-4" />
        </Button>
      </div>
    </div>
  );
};

export const DataTable = <T extends Record<string, any>>({
  columns,
  dataSource,
  loading = false,
  rowKey = 'id',
  pagination = { current: 1, pageSize: 10, total: 0 },
  rowSelection,
  size = 'middle',
  bordered = false,
  showHeader = true,
  title,
  footer,
  className,
  onSort,
  onFilter,
  onChange,
  emptyLabel = 'No data available',
  ...props
}: DataTableProps<T> & {
  emptyLabel?: React.ReactNode;
  emptyMessage?: React.ReactNode;
  data?: T[];
  enableSorting?: boolean;
  enableFiltering?: boolean;
  enablePagination?: boolean;
  pageSize?: number;
}) => {
  const resolvedDataSource: T[] = useMemo(() => {
    if (Array.isArray(dataSource)) return dataSource;
    if (Array.isArray((props as any).data)) return (props as any).data;
    return [];
  }, [dataSource, (props as any).data]);

  const resolvedEmptyLabel = (props as any).emptyMessage ?? (props as any).emptyTitle ?? emptyLabel;

  const resolvedColumns = useMemo<Column<T>[]>(() => {
    if (!Array.isArray(columns)) return [];
    return columns.map((col: any, colIdx: number) => {
      const dataIndex = col.dataIndex ?? col.accessorKey ?? col.id ?? col.key ?? '';
      const key = String(
        (col.key !== undefined && col.key !== '' ? col.key : null) ??
          (col.id !== undefined && col.id !== '' ? col.id : null) ??
          (col.accessorKey !== undefined && col.accessorKey !== '' ? col.accessorKey : null) ??
          (col.dataIndex !== undefined && col.dataIndex !== '' ? col.dataIndex : null) ??
          `col-${colIdx}`
      );
      const title =
        col.title ??
        (typeof col.header === 'function' ? col.header({}) : col.header) ??
        key;
      const align = col.align ?? (col.alignRight ? 'right' : 'left');
      let render = col.render;
      if (typeof render === 'function') {
        const originalRender = render;
        render = (value: any, record: T, rowIdx: number) => {
          const valToPass = (dataIndex !== '' && value !== undefined) ? value : record;
          return originalRender(valToPass, record, rowIdx);
        };
      } else if (!render && typeof col.cell === 'function') {
        render = (value: any, record: T, rowIdx: number) =>
          col.cell({
            ...(record && typeof record === 'object' ? record : {}),
            row: {
              original: record,
              index: rowIdx,
              getValue: (k?: string) => record?.[(k ?? dataIndex) as keyof T],
            },
            getValue: () => value,
            value,
            record,
            index: rowIdx,
          });
      }
      return {
        ...col,
        key,
        title,
        dataIndex,
        align,
        sortable:
          col.sortable ??
          (Boolean((props as any).enableSorting) && Boolean(dataIndex)),
        render,
      };
    });
  }, [columns, (props as any).enableSorting]);

  const resolvedPagination =
    (props as any).enablePagination === false ? false : pagination;

  const [sortConfig, setSortConfig] = useState<SortConfig>({ key: '', direction: null });
  const [filters, setFilters] = useState<FilterValue>({});
  const [selectedRowKeys, setSelectedRowKeys] = useState<React.Key[]>(
    rowSelection?.selectedRowKeys || []
  );

  const isControlled = !!onChange;

  const [internalPage, setInternalPage] = useState<number>(() => 
    (resolvedPagination && typeof resolvedPagination === 'object' && resolvedPagination.current) ? Math.max(1, Number(resolvedPagination.current)) : 1
  );
  const [internalPageSize, setInternalPageSize] = useState<number>(() => 
    (props as any).pageSize
      ? Math.max(1, Number((props as any).pageSize))
      : (resolvedPagination && typeof resolvedPagination === 'object' && resolvedPagination.pageSize)
        ? Math.max(1, Number(resolvedPagination.pageSize))
        : 10
  );

  const current = isControlled ? 
    ((resolvedPagination && typeof resolvedPagination === 'object' && resolvedPagination.current) ? Math.max(1, Number(resolvedPagination.current)) : 1) 
    : internalPage;
    
  const pageSize = isControlled ? 
    ((resolvedPagination && typeof resolvedPagination === 'object' && resolvedPagination.pageSize) ? Math.max(1, Number(resolvedPagination.pageSize)) : 10) 
    : internalPageSize;

  // Filter and sort data
  const processedData = useMemo(() => {
    let result = [...resolvedDataSource];
    
    // Apply filters
    Object.entries(filters).forEach(([key, value]) => {
      if (value !== '' && value !== null && value !== undefined) {
        result = result.filter(item => {
          const itemValue = item[key];
          if (typeof itemValue === 'string') {
            return itemValue.toLowerCase().includes(String(value).toLowerCase());
          }
          return itemValue === value;
        });
      }
    });
    
    // Apply sorting
    if (sortConfig.key && sortConfig.direction) {
      result.sort((a, b) => {
        const aValue = a[sortConfig.key];
        const bValue = b[sortConfig.key];
        
        if (aValue === bValue) return 0;
        
        const comparison = aValue < bValue ? -1 : 1;
        return sortConfig.direction === 'asc' ? comparison : -comparison;
      });
    }
    
    return result;
  }, [resolvedDataSource, filters, sortConfig]);

  // Pagination logic
  const paginatedData = useMemo(() => {
    if (resolvedPagination === false) return processedData;
    const startIndex = (current - 1) * pageSize;
    return processedData.slice(startIndex, startIndex + pageSize);
  }, [processedData, resolvedPagination, current, pageSize]);

  // Update pagination total
  const currentPagination = useMemo(() => {
    if (resolvedPagination === false) return false;
    return {
      ...(typeof resolvedPagination === 'object' ? resolvedPagination : {}),
      current,
      pageSize,
      total: processedData.length,
    };
  }, [resolvedPagination, current, pageSize, processedData.length]);

  React.useEffect(() => {
    if (!isControlled) {
      const maxPage = Math.max(1, Math.ceil(processedData.length / pageSize));
      if (internalPage > maxPage) {
        setInternalPage(maxPage);
      }
    }
  }, [processedData.length, pageSize, internalPage, isControlled]);

  // Get row key function
  const resolvedRowKey = rowKey ?? (props as any).keyExtractor ?? 'id';
  const getRowKey = useCallback((record: T, index: number): React.Key => {
    if (typeof resolvedRowKey === 'function') {
      const k = resolvedRowKey(record, index);
      return k !== undefined && k !== null && k !== '' ? k : `row-${index}`;
    }
    const val = record?.[resolvedRowKey];
    return val !== undefined && val !== null && val !== '' ? val : `row-${index}`;
  }, [resolvedRowKey]);

  // Handle sorting
  const handleSort = useCallback((columnKey: string) => {
    let newDirection: 'asc' | 'desc' | null;
    if (sortConfig.key !== columnKey) {
      newDirection = 'asc';
    } else if (sortConfig.direction === 'asc') {
      newDirection = 'desc';
    } else if (sortConfig.direction === 'desc') {
      newDirection = null;
    } else {
      newDirection = 'asc';
    }
    const newSortConfig: SortConfig = { key: columnKey, direction: newDirection };
    setSortConfig(newSortConfig);
    onSort?.(newSortConfig);
    onChange?.((currentPagination || resolvedPagination) as PaginationConfig, filters, newSortConfig);
  }, [sortConfig, resolvedPagination, currentPagination, filters, onSort, onChange]);

  // Handle filtering
  const handleFilter = useCallback((columnKey: string, value: any) => {
    const newFilters = { ...filters };
    if (value === '' || value === null || value === undefined) {
      delete newFilters[columnKey];
    } else {
      newFilters[columnKey] = value;
    }
    
    setFilters(newFilters);
    onFilter?.(newFilters);
    onChange?.((currentPagination || resolvedPagination) as PaginationConfig, newFilters, sortConfig);
  }, [filters, resolvedPagination, currentPagination, sortConfig, onFilter, onChange]);

  // Handle row selection
  const handleRowSelect = useCallback((record: T, selected: boolean) => {
    const key = getRowKey(record, 0);
    let newSelectedKeys: React.Key[];
    
    if (rowSelection?.type === 'radio') {
      newSelectedKeys = selected ? [key] : [];
    } else {
      newSelectedKeys = selected 
        ? [...selectedRowKeys, key]
        : selectedRowKeys.filter(k => k !== key);
    }
    
    setSelectedRowKeys(newSelectedKeys);
    const selectedRows = resolvedDataSource.filter((item, idx) => 
      newSelectedKeys.includes(getRowKey(item, idx))
    );
    
    rowSelection?.onChange?.(newSelectedKeys, selectedRows);
    rowSelection?.onSelect?.(record, selected, selectedRows, {} as Event);
  }, [selectedRowKeys, rowSelection, resolvedDataSource, getRowKey]);

  // Handle select all
  const handleSelectAll = useCallback((selected: boolean) => {
    const newSelectedKeys = selected 
      ? resolvedDataSource.map((item, index) => getRowKey(item, index))
      : [];
    
    setSelectedRowKeys(newSelectedKeys);
    const selectedRows = selected ? resolvedDataSource : [];
    
    rowSelection?.onChange?.(newSelectedKeys, selectedRows);
    rowSelection?.onSelectAll?.(selected, selectedRows, resolvedDataSource);
  }, [resolvedDataSource, rowSelection, getRowKey]);

  // Selection state
  const isAllSelected = selectedRowKeys.length === resolvedDataSource.length && resolvedDataSource.length > 0;
  const isIndeterminate = selectedRowKeys.length > 0 && selectedRowKeys.length < resolvedDataSource.length;

  // Mobile-first responsive: useBreakpoint to switch between table and card layouts
  const { isBelow } = useBreakpoint();

  if (loading) {
    return (
      <div className={cn("w-full", className)}>
        {title && <div className="mb-4">{title()}</div>}
      <div className="border border-gray-200 dark:border-gray-800 rounded-lg overflow-hidden">
          <div className="p-4 space-y-3">
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="flex space-x-4">
                <Skeleton className="h-4 w-8" />
                <Skeleton className="h-4 flex-1" />
                <Skeleton className="h-4 w-24" />
                <Skeleton className="h-4 w-16" />
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (!Array.isArray(columns) || (!Array.isArray(dataSource) && !Array.isArray((props as any).data))) {
    return <div className="text-gray-500 p-4 text-center">Loading table data...</div>;
  }

  return (
    <div className={cn("w-full", className)}>
      {title && <div className="mb-4">{title()}</div>}

      <div className="border border-gray-200 dark:border-gray-800 rounded-lg overflow-hidden">
        {/* Card layout for mobile */}
        {isBelow('md') ? (
          <div className="space-y-4 p-2">
            {paginatedData.length === 0 ? (
              <div className="text-gray-500 dark:text-gray-400 text-center py-8">
                <div className="text-4xl mb-2">📋</div>
                <div>{resolvedEmptyLabel}</div>
              </div>
            ) : (
              paginatedData.map((record, index) => {
                const key = getRowKey(record, index);
                const isSelected = selectedRowKeys.includes(key);

                return (
                  <Card
                    key={key}
                    variant={isSelected ? "elevated" : "default"}
                    padding="sm"
                    className={cn(
                      "transition-shadow",
                      isSelected && "border-primary-600 shadow-lg"
                    )}
                  >
                    <CardContent className="space-y-2">
                      {rowSelection && (
                        <div className="flex items-center mb-2">
                          <Checkbox
                            checked={isSelected}
                            onChange={(e) => handleRowSelect(record, e.target.checked)}
                            {...rowSelection.getCheckboxProps?.(record)}
                          />
                          <span className="ml-2 text-xs text-gray-500">Select</span>
                        </div>
                      )}
                      {resolvedColumns.map((column, colIdx) => (
                        <div key={column.key || `col-${colIdx}`} className="flex flex-wrap justify-between items-start gap-2 py-1.5 border-b border-gray-200 dark:border-gray-800 last:border-b-0 min-w-0">
                          <span className="font-medium text-xs sm:text-sm text-gray-700 dark:text-gray-300 shrink-0">{column.title}</span>
                          <span className="text-xs sm:text-sm text-gray-900 dark:text-gray-100 min-w-0 break-words text-right ml-auto">
                            {column.render
                              ? column.render(record[(column.dataIndex ?? '') as keyof T], record, index)
                              : String(record[(column.dataIndex ?? '') as keyof T] ?? '')
                            }
                          </span>
                        </div>
                      ))}
                    </CardContent>
                  </Card>
                );
              })
            )}
          </div>
        ) : (
          // Table layout for desktop/tablet
          <div className="overflow-x-auto">
            <table className={cn(tableVariants({ size, bordered }))}>
              {showHeader && (
                <thead>
                  <tr>
                    {rowSelection && (
                      <th className={cn(cellVariants({ size, type: "header" }), "w-12")}>
                        {rowSelection.type !== 'radio' && (
                          <Checkbox
                            checked={isAllSelected}
                            onChange={(e) => handleSelectAll(e.target.checked)}
                            className={cn(isIndeterminate && "indeterminate")}
                          />
                        )}
                      </th>
                    )}
                    
                    {resolvedColumns.map((column, colIdx) => (
                      <th
                        key={column.key || `col-${colIdx}`}
                        className={cn(
                          cellVariants({
                            size,
                            align: column.align as "left" | "center" | "right" | undefined,
                            type: "header"
                          }),
                          column.width && `w-[${column.width}]`
                        )}
                      >
                        <div className="flex items-center justify-between">
                          <div className="flex items-center space-x-2">
                            <span>{column.title}</span>
                            {column.sortable && (
                              <button
                                onClick={() => handleSort(String(column.dataIndex || column.key))}
                                className="flex flex-col items-center hover:text-primary-600"
                              >
                                <ChevronUp
                                  className={cn(
                                    "h-3 w-3",
                                    sortConfig.key === String(column.dataIndex || column.key) && sortConfig.direction === 'asc'
                                      ? "text-primary-600"
                                      : "text-gray-400 dark:text-gray-500"
                                  )}
                                />
                                <ChevronDown
                                  className={cn(
                                    "h-3 w-3 -mt-1",
                                    sortConfig.key === String(column.dataIndex || column.key) && sortConfig.direction === 'desc'
                                      ? "text-primary-600"
                                      : "text-gray-400 dark:text-gray-500"
                                  )}
                                />
                              </button>
                            )}
                          </div>
                          
                          <ColumnFilter
                            column={column}
                            value={filters[column.key || '']}
                            onChange={(value) => handleFilter(column.key || '', value)}
                          />
                        </div>
                      </th>
                    ))}
                  </tr>
                </thead>
              )}
              
              <tbody>
                {paginatedData.length === 0 ? (
                  <tr>
                    <td
                      colSpan={resolvedColumns.length + (rowSelection ? 1 : 0)}
                      className={cn(cellVariants({ size, align: "center" }), "py-8")}
                    >
                      <div className="text-gray-500">
                        <div className="text-4xl mb-2">📋</div>
                        <div>{resolvedEmptyLabel}</div>
                      </div>
                    </td>
                  </tr>
                ) : (
                  paginatedData.map((record, index) => {
                    const key = getRowKey(record, index);
                    const isSelected = selectedRowKeys.includes(key);
                    
                    return (
                      <tr
                        key={key}
                        className={cn(
                          "hover:bg-gray-50 dark:hover:bg-gray-800/50 transition-colors",
                          isSelected && "bg-primary-50 dark:bg-primary-900/20"
                        )}
                        {...(props.onRow?.(record, index) ?? {})}
                      >
                        {rowSelection && (
                          <td className={cn(cellVariants({ size }))}>
                            <Checkbox
                              checked={isSelected}
                              onChange={(e) => handleRowSelect(record, e.target.checked)}
                              {...rowSelection.getCheckboxProps?.(record)}
                            />
                          </td>
                        )}
                        
                        {resolvedColumns.map((column, colIdx) => (
                          <td
                            key={column.key || `col-${colIdx}`}
                            className={cn(cellVariants({
                              size,
                              align: column.align as "left" | "center" | "right" | undefined
                            }))}
                          >
                            {column.render
                              ? column.render(record[(column.dataIndex ?? '') as keyof T], record, index)
                              : String(record[(column.dataIndex ?? '') as keyof T] ?? '')
                            }
                          </td>
                        ))}
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        )}
        {/* Always show pagination controls below data */}
        {currentPagination && (
          <div className="pt-2">
            <TablePagination
              pagination={currentPagination}
              onChange={(page, size) => {
                if (!isControlled) {
                  setInternalPage(page);
                  setInternalPageSize(size);
                }
                const newPagination = { ...currentPagination, current: page, pageSize: size };
                onChange?.(newPagination, filters, sortConfig);
              }}
            />
          </div>
        )}
      </div>

      {footer && <div className="mt-4">{footer()}</div>}
    </div>
  );
};

DataTable.displayName = "DataTable";