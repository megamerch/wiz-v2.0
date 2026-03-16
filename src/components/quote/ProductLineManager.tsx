import { useState, useEffect } from 'react';
import { Plus, Trash2, Upload, X } from 'lucide-react';
import { supabase } from '../../lib/supabase';

interface Decoration {
  id: string;
  type: 'embroidery' | 'print';
  variation: string;
  artwork?: File;
  artworkPreview?: string;
  artworkName?: string;
}

interface ProductLine {
  id: string;
  productId: string;
  productName: string;
  colour: string;
  size: string;
  quantity: number;
  decorations: Decoration[];
}

interface ProductLineManagerProps {
  onChange: (lines: ProductLine[]) => void;
}

export default function ProductLineManager({ onChange }: ProductLineManagerProps) {
  const [lines, setLines] = useState<ProductLine[]>([]);
  const [catalogueProducts, setCatalogueProducts] = useState<any[]>([]);
  const [loadingProducts, setLoadingProducts] = useState(false);

  useEffect(() => {
    loadCatalogueProducts();
  }, []);

  async function loadCatalogueProducts() {
    setLoadingProducts(true);
    const { data } = await supabase
      .from('stock_items')
      .select('*')
      .order('name')
      .limit(500);

    if (data) {
      setCatalogueProducts(data);
    }
    setLoadingProducts(false);
  }

  const decorationVariations = {
    embroidery: [
      'Left Breast',
      'Right Breast',
      'Center Chest',
      'Left Sleeve',
      'Right Sleeve',
      'Center Back',
      'Back Neck',
    ],
    print: [
      'Left Breast',
      'Right Breast',
      'Center Front',
      'Left Sleeve',
      'Right Sleeve',
      'Center Back',
      'Full Back',
    ],
  };

  function addNewLine() {
    const newLine: ProductLine = {
      id: `line-${Date.now()}-${Math.random()}`,
      productId: '',
      productName: '',
      colour: '',
      size: '',
      quantity: 0,
      decorations: [],
    };
    const updated = [...lines, newLine];
    setLines(updated);
    onChange(updated);
  }

  function addDecoration(lineId: string) {
    const updated = lines.map(line => {
      if (line.id === lineId) {
        const newDecoration: Decoration = {
          id: `dec-${Date.now()}-${Math.random()}`,
          type: 'print',
          variation: '',
        };
        return { ...line, decorations: [...line.decorations, newDecoration] };
      }
      return line;
    });
    setLines(updated);
    onChange(updated);
  }

  function removeDecoration(lineId: string, decorationId: string) {
    const updated = lines.map(line => {
      if (line.id === lineId) {
        return { ...line, decorations: line.decorations.filter(d => d.id !== decorationId) };
      }
      return line;
    });
    setLines(updated);
    onChange(updated);
  }

  function updateDecoration(lineId: string, decorationId: string, updates: Partial<Decoration>) {
    const updated = lines.map(line => {
      if (line.id === lineId) {
        return {
          ...line,
          decorations: line.decorations.map(dec =>
            dec.id === decorationId ? { ...dec, ...updates } : dec
          ),
        };
      }
      return line;
    });
    setLines(updated);
    onChange(updated);
  }

  function handleArtworkUpload(lineId: string, decorationId: string, file: File | null) {
    if (!file) return;

    const isImage = file.type.startsWith('image/');

    if (isImage) {
      const reader = new FileReader();
      reader.onloadend = () => {
        const updated = lines.map(line => {
          if (line.id === lineId) {
            return {
              ...line,
              decorations: line.decorations.map(dec =>
                dec.id === decorationId
                  ? { ...dec, artwork: file, artworkPreview: reader.result as string, artworkName: file.name }
                  : dec
              ),
            };
          }
          return line;
        });
        setLines(updated);
        onChange(updated);
      };
      reader.readAsDataURL(file);
    } else {
      const updated = lines.map(line => {
        if (line.id === lineId) {
          return {
            ...line,
            decorations: line.decorations.map(dec =>
              dec.id === decorationId
                ? { ...dec, artwork: file, artworkPreview: 'file', artworkName: file.name }
                : dec
            ),
          };
        }
        return line;
      });
      setLines(updated);
      onChange(updated);
    }
  }

  function removeArtwork(lineId: string, decorationId: string) {
    const updated = lines.map(line => {
      if (line.id === lineId) {
        return {
          ...line,
          decorations: line.decorations.map(dec =>
            dec.id === decorationId
              ? { ...dec, artwork: undefined, artworkPreview: undefined, artworkName: undefined }
              : dec
          ),
        };
      }
      return line;
    });
    setLines(updated);
    onChange(updated);
  }

  function removeLine(id: string) {
    const updated = lines.filter(line => line.id !== id);
    setLines(updated);
    onChange(updated);
  }

  function updateLine(id: string, field: keyof ProductLine, value: any) {
    const updated = lines.map(line =>
      line.id === id ? { ...line, [field]: value } : line
    );
    setLines(updated);
    onChange(updated);
  }

  const totalQty = lines.reduce((sum, line) => sum + (line.quantity || 0), 0);

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between mb-2">
        <h4 className="text-sm font-semibold text-slate-800">Line Items</h4>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={addNewLine}
            className="px-3 py-1.5 bg-blue-600 text-white rounded text-xs font-medium hover:bg-blue-700 transition-colors inline-flex items-center gap-1"
          >
            <Plus className="w-3.5 h-3.5" />
            Add New Product
          </button>
        </div>
      </div>

      <div className="space-y-4">
        {lines.length === 0 ? (
          <div className="bg-slate-50 border-2 border-dashed border-slate-300 rounded-lg p-8 text-center">
            <p className="text-sm text-slate-500">No products added. Click "Add New Product" to start.</p>
          </div>
        ) : (
          lines.map((line, index) => (
            <div key={line.id} className="border border-slate-300 rounded-lg overflow-hidden">
              <div className="bg-slate-100 px-4 py-2 flex items-center justify-between border-b border-slate-300">
                <span className="text-xs font-semibold text-slate-700">Item #{index + 1}</span>
                <button
                  type="button"
                  onClick={() => removeLine(line.id)}
                  className="p-1 hover:bg-red-50 rounded text-red-600 transition-colors"
                  title="Delete product"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>

              <div className="p-4 bg-white">
                <div className="grid grid-cols-1 md:grid-cols-4 gap-3 mb-4">
                  <div className="md:col-span-2">
                    <label className="block text-xs font-medium text-slate-700 mb-1">Product Name</label>
                    <input
                      type="text"
                      list={`products-${line.id}`}
                      value={line.productName}
                      onChange={(e) => {
                        updateLine(line.id, 'productName', e.target.value);
                        const product = catalogueProducts.find(p => p.name === e.target.value);
                        if (product) {
                          updateLine(line.id, 'productId', product.id);
                        }
                      }}
                      placeholder="Type or select product..."
                      className="w-full px-3 py-2 border border-slate-300 rounded text-xs focus:ring-1 focus:ring-blue-500 focus:border-blue-500 outline-none"
                    />
                    <datalist id={`products-${line.id}`}>
                      {catalogueProducts.map(product => (
                        <option key={product.id} value={product.name} />
                      ))}
                    </datalist>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">Colour</label>
                    <input
                      type="text"
                      value={line.colour}
                      onChange={(e) => updateLine(line.id, 'colour', e.target.value)}
                      placeholder="Black"
                      className="w-full px-3 py-2 border border-slate-300 rounded text-xs focus:ring-1 focus:ring-blue-500 outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">Total Quantity</label>
                    <input
                      type="number"
                      min="0"
                      value={line.quantity || ''}
                      onChange={(e) => updateLine(line.id, 'quantity', parseInt(e.target.value) || 0)}
                      placeholder="0"
                      className="w-full px-3 py-2 border border-slate-300 rounded text-xs focus:ring-1 focus:ring-blue-500 outline-none"
                    />
                  </div>
                  <div className="md:col-span-4">
                    <label className="block text-xs font-medium text-slate-700 mb-1">Size Breakdown</label>
                    <input
                      type="text"
                      value={line.size}
                      onChange={(e) => updateLine(line.id, 'size', e.target.value)}
                      placeholder="e.g., S x5, M x10, L x8, XL x2"
                      className="w-full px-3 py-2 border border-slate-300 rounded text-xs focus:ring-1 focus:ring-blue-500 outline-none"
                    />
                  </div>
                </div>

                <div className="border-t border-slate-200 pt-4">
                  <div className="flex items-center justify-between mb-3">
                    <label className="block text-xs font-semibold text-slate-700">Decorations</label>
                    <button
                      type="button"
                      onClick={() => addDecoration(line.id)}
                      className="px-2 py-1 bg-green-600 text-white rounded text-xs font-medium hover:bg-green-700 transition-colors inline-flex items-center gap-1"
                    >
                      <Plus className="w-3 h-3" />
                      Add Decoration
                    </button>
                  </div>

                  {line.decorations.length === 0 ? (
                    <div className="bg-slate-50 border border-slate-200 rounded p-3 text-center">
                      <p className="text-xs text-slate-500">No decorations added. Click "Add Decoration" to start.</p>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {line.decorations.map((decoration, decIndex) => (
                        <div key={decoration.id} className="bg-slate-50 border border-slate-200 rounded-lg p-3">
                          <div className="flex items-start gap-3">
                            <div className="flex-1 grid grid-cols-1 md:grid-cols-3 gap-3">
                              <div>
                                <label className="block text-xs font-medium text-slate-700 mb-1">
                                  Type
                                </label>
                                <select
                                  value={decoration.type}
                                  onChange={(e) => {
                                    updateDecoration(line.id, decoration.id, { type: e.target.value as 'print' | 'embroidery', variation: '' });
                                  }}
                                  className="w-full px-2 py-1.5 border border-slate-300 rounded text-xs focus:ring-1 focus:ring-blue-500 outline-none bg-white"
                                >
                                  <option value="print">Print</option>
                                  <option value="embroidery">Embroidery</option>
                                </select>
                              </div>
                              <div>
                                <label className="block text-xs font-medium text-slate-700 mb-1">
                                  Position
                                </label>
                                <select
                                  value={decoration.variation}
                                  onChange={(e) => updateDecoration(line.id, decoration.id, { variation: e.target.value })}
                                  className="w-full px-2 py-1.5 border border-slate-300 rounded text-xs focus:ring-1 focus:ring-blue-500 outline-none bg-white"
                                >
                                  <option value="">Select position...</option>
                                  {decorationVariations[decoration.type].map(variant => (
                                    <option key={variant} value={variant}>{variant}</option>
                                  ))}
                                </select>
                              </div>
                              <div>
                                <label className="block text-xs font-medium text-slate-700 mb-1">
                                  Artwork
                                </label>
                                {decoration.artworkPreview ? (
                                  <div className="relative inline-block">
                                    {decoration.artworkPreview === 'file' ? (
                                      <div className="w-12 h-12 flex items-center justify-center rounded border border-slate-300 bg-slate-100">
                                        <Upload className="w-4 h-4 text-slate-500" />
                                      </div>
                                    ) : (
                                      <img
                                        src={decoration.artworkPreview}
                                        alt="Artwork preview"
                                        className="w-12 h-12 object-cover rounded border border-slate-300"
                                      />
                                    )}
                                    {decoration.artworkName && (
                                      <p className="text-[10px] text-slate-500 mt-0.5 truncate max-w-[80px]">{decoration.artworkName}</p>
                                    )}
                                    <button
                                      type="button"
                                      onClick={() => removeArtwork(line.id, decoration.id)}
                                      className="absolute -top-1 -right-1 p-0.5 bg-red-600 text-white rounded-full hover:bg-red-700 transition-colors"
                                    >
                                      <X className="w-3 h-3" />
                                    </button>
                                  </div>
                                ) : (
                                  <label className="block">
                                    <input
                                      type="file"
                                      accept=".png,.jpg,.jpeg,.pdf,.svg,.eps,.ai"
                                      onChange={(e) => {
                                        const file = e.target.files?.[0];
                                        if (file) handleArtworkUpload(line.id, decoration.id, file);
                                      }}
                                      className="hidden"
                                    />
                                    <div className="flex items-center justify-center p-2 border-2 border-dashed border-slate-300 rounded cursor-pointer hover:border-blue-500 transition-colors">
                                      <Upload className="w-4 h-4 text-slate-400" />
                                    </div>
                                  </label>
                                )}
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={() => removeDecoration(line.id, decoration.id)}
                              className="p-1 hover:bg-red-50 rounded text-red-600 transition-colors"
                              title="Remove decoration"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          ))
        )}

        {lines.length > 0 && (
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
            <div className="flex items-center justify-between">
              <span className="text-sm font-semibold text-slate-800">Total Quantity</span>
              <span className="text-lg font-bold text-blue-700">{totalQty} items</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
