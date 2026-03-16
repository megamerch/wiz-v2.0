import { useState } from 'react';
import { ChevronDown, ChevronRight, Folder } from 'lucide-react';
import type { PFCategory } from '../../types';

interface CategoryGroup {
  group_code: string;
  group_desc: string;
  categories: PFCategory[];
}

interface CategoryTreeProps {
  categories: PFCategory[];
  selectedGroup: string;
  selectedCat: string;
  onSelect: (groupCode: string, catCode: string) => void;
  modelCounts?: Record<string, number>;
}

export default function CategoryTree({ categories, selectedGroup, selectedCat, onSelect, modelCounts = {} }: CategoryTreeProps) {
  const groups = categories.reduce<CategoryGroup[]>((acc, cat) => {
    let group = acc.find((g) => g.group_code === cat.group_code);
    if (!group) {
      group = { group_code: cat.group_code, group_desc: cat.group_desc, categories: [] };
      acc.push(group);
    }
    group.categories.push(cat);
    return acc;
  }, []);

  groups.sort((a, b) => a.group_desc.localeCompare(b.group_desc));

  const [expanded, setExpanded] = useState<Set<string>>(() => {
    const initial = new Set<string>();
    if (selectedGroup) initial.add(selectedGroup);
    return initial;
  });

  function toggleGroup(code: string) {
    setExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(code)) next.delete(code);
      else next.add(code);
      return next;
    });
  }

  return (
    <div className="space-y-0.5">
      <button
        onClick={() => onSelect('', '')}
        className={`w-full text-left px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
          !selectedGroup && !selectedCat
            ? 'bg-teal-50 text-teal-700'
            : 'text-slate-600 hover:bg-slate-50'
        }`}
      >
        All Products
      </button>

      {groups.map((group) => {
        const isExpanded = expanded.has(group.group_code);
        const isGroupSelected = selectedGroup === group.group_code && !selectedCat;
        const groupCount = group.categories.reduce((sum, c) => {
          return sum + (modelCounts[`${c.group_code}__${c.cat_code}`] ?? 0);
        }, 0);

        return (
          <div key={group.group_code}>
            <div className="flex items-center">
              <button
                onClick={() => toggleGroup(group.group_code)}
                className="p-1 hover:bg-slate-100 rounded transition-colors"
              >
                {isExpanded ? (
                  <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
                ) : (
                  <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
                )}
              </button>
              <button
                onClick={() => onSelect(group.group_code, '')}
                className={`flex-1 flex items-center gap-2 px-2 py-1.5 rounded-lg text-sm font-medium transition-colors ${
                  isGroupSelected ? 'bg-teal-50 text-teal-700' : 'text-slate-700 hover:bg-slate-50'
                }`}
              >
                <Folder className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">{group.group_desc}</span>
                {groupCount > 0 && (
                  <span className="text-xs text-slate-400 ml-auto">{groupCount}</span>
                )}
              </button>
            </div>

            {isExpanded && (
              <div className="ml-6 space-y-0.5 mt-0.5">
                {group.categories
                  .sort((a, b) => a.cat_desc.localeCompare(b.cat_desc))
                  .map((cat) => {
                    const isSelected = selectedGroup === cat.group_code && selectedCat === cat.cat_code;
                    const count = modelCounts[`${cat.group_code}__${cat.cat_code}`] ?? 0;

                    return (
                      <button
                        key={`${cat.group_code}__${cat.cat_code}`}
                        onClick={() => onSelect(cat.group_code, cat.cat_code)}
                        className={`w-full flex items-center justify-between px-3 py-1.5 rounded-lg text-sm transition-colors ${
                          isSelected
                            ? 'bg-teal-50 text-teal-700 font-medium'
                            : 'text-slate-500 hover:bg-slate-50 hover:text-slate-700'
                        }`}
                      >
                        <span className="truncate">{cat.cat_desc}</span>
                        {count > 0 && <span className="text-xs text-slate-400">{count}</span>}
                      </button>
                    );
                  })}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
