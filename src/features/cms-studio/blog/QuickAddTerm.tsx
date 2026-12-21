'use client';

import { useState } from 'react';
import { Plus } from 'lucide-react';
import { toast } from 'sonner';
import { errorMessage } from '@/lib/api/client';
import { TAXONOMY_META, type TaxonomyKind } from '@/features/blog/constants';
import { useSaveTerm } from '@/features/blog/hooks';
import type { BlogTerm } from '@/features/blog/types';

interface QuickAddTermProps {
  kind: TaxonomyKind;
  placeholder: string;
  onCreated: (term: BlogTerm) => void;
}

export function QuickAddTerm({ kind, placeholder, onCreated }: QuickAddTermProps) {
  const meta = TAXONOMY_META[kind];
  const saveTerm = useSaveTerm(kind);
  const [name, setName] = useState('');
  const trimmed = name.trim();

  const add = async () => {
    if (!trimmed || saveTerm.isPending) return;
    try {
      const result = (await saveTerm.mutateAsync({ input: { name: trimmed, slug: '', description: '' } })) as {
        term?: BlogTerm;
      };
      if (result?.term) onCreated(result.term);
      setName('');
      toast.success(`${meta.singular} “${trimmed}” added.`);
    } catch (err) {
      toast.error(errorMessage(err));
    }
  };

  return (
    <div className='cms-blog__quick-add'>
      <input
        className='cms-studio__input'
        value={name}
        onChange={(e) => setName(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter') {
            e.preventDefault();
            add();
          }
        }}
        placeholder={placeholder}
        aria-label={`New ${meta.singular.toLowerCase()} name`}
        maxLength={100}
      />
      <button type='button' className='cms-btn' onClick={add} disabled={!trimmed || saveTerm.isPending}>
        <Plus size={14} strokeWidth={2.25} aria-hidden />
        {saveTerm.isPending ? 'Adding…' : 'Add'}
      </button>
    </div>
  );
}
