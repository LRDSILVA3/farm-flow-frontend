
import { useState } from "react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Check, ChevronsUpDown, Plus, Search } from "lucide-react";
import { cn } from "@/lib/utils";

interface Farm {
  id: string;
  name: string;
  clientName: string;
  area: string;
}

interface FarmSelectProps {
  value: string;
  onValueChange: (value: string) => void;
  farms: Farm[];
  disabled?: boolean;
  onCreateNew?: () => void;
}

export const FarmSelect = ({ value, onValueChange, farms, disabled, onCreateNew }: FarmSelectProps) => {
  const [open, setOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");

  const filteredFarms = farms.filter(farm =>
    farm.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    (farm.clientName || "").toLowerCase().includes(searchTerm.toLowerCase())
  );

  const selectedFarm = farms.find(f => f.id === value);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          type="button"
          variant="outline"
          role="combobox"
          aria-expanded={open}
          disabled={disabled}
          className="w-full justify-between font-normal"
        >
          <span className="flex-1 overflow-hidden text-ellipsis whitespace-nowrap text-left">
            {selectedFarm ? `${selectedFarm.name}${selectedFarm.clientName ? ` - ${selectedFarm.clientName}` : ""}` : "Selecione uma fazenda"}
          </span>
          <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="z-[60] w-full p-0" align="start">
        <div className="flex items-center border-b px-3 py-2">
          <Search className="mr-2 h-4 w-4 shrink-0 opacity-50" />
          <Input
            placeholder="Buscar fazenda..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="h-8 border-0 p-0 focus-visible:ring-0"
          />
        </div>
        <div className="max-h-60 overflow-y-auto">
          {filteredFarms.length === 0 ? (
            <div className="px-3 py-2 text-sm text-muted-foreground">
              Nenhuma fazenda encontrada
            </div>
          ) : (
            filteredFarms.map((farm) => (
              <div
                key={farm.id}
                className={cn(
                  "flex cursor-pointer items-center px-3 py-2 hover:bg-accent text-sm",
                  value === farm.id && "bg-accent"
                )}
                onClick={() => {
                  onValueChange(farm.id);
                  setOpen(false);
                  setSearchTerm("");
                }}
              >
                <Check
                  className={cn(
                    "mr-2 h-4 w-4 shrink-0",
                    value === farm.id ? "opacity-100" : "opacity-0"
                  )}
                />
                <span className="truncate">
                  {farm.name}{farm.clientName ? ` - ${farm.clientName}` : ""}
                </span>
              </div>
            ))
          )}
        </div>
        {onCreateNew && (
          <div className="border-t p-1.5 bg-muted/20">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="w-full justify-start h-8 text-xs font-semibold text-primary hover:text-primary hover:bg-primary/10 gap-1.5"
              onClick={() => {
                setOpen(false);
                setSearchTerm("");
                onCreateNew();
              }}
            >
              <Plus className="h-3.5 w-3.5" />
              Cadastrar Nova Fazenda
            </Button>
          </div>
        )}
      </PopoverContent>
    </Popover>
  );
};
