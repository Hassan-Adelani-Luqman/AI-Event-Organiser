"use client";

import { useTranslations } from "next-intl";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  PROVINCES,
  getCity,
  getDistrict,
  listCities,
} from "@/convex/lib/locations";

type CitySelectProps = {
  value?: string;
  onChange: (citySlug: string) => void;
  placeholder?: string;
  id?: string;
  className?: string;
  "aria-label"?: string;
};

/** One select for every city, grouped under its province. */
export function CitySelect({
  value,
  onChange,
  placeholder,
  id,
  className,
  "aria-label": ariaLabel,
}: CitySelectProps) {
  const t = useTranslations("CitySelect");
  return (
    <Select value={value ?? ""} onValueChange={onChange}>
      <SelectTrigger id={id} className={className} aria-label={ariaLabel}>
        <SelectValue placeholder={placeholder ?? t("placeholder")} />
      </SelectTrigger>
      <SelectContent>
        {PROVINCES.map((province) => (
          <SelectGroup key={province.slug}>
            <SelectLabel>{province.name}</SelectLabel>
            {listCities(province.slug).map((city) => (
              <SelectItem key={city.slug} value={city.slug}>
                {city.name}
              </SelectItem>
            ))}
          </SelectGroup>
        ))}
      </SelectContent>
    </Select>
  );
}

const NO_DISTRICT = "none";

type DistrictSelectProps = {
  citySlug?: string;
  value?: string;
  onChange: (districtSlug: string | undefined) => void;
  id?: string;
  className?: string;
};

/**
 * Pick an area within a city made of several districts (Kigali). Renders
 * nothing for single-district cities.
 */
export function DistrictSelect({
  citySlug,
  value,
  onChange,
  id,
  className,
}: DistrictSelectProps) {
  const t = useTranslations("CitySelect");
  const city = citySlug ? getCity(citySlug) : undefined;
  if (!city || city.districts.length < 2) return null;

  return (
    <Select
      value={value ?? NO_DISTRICT}
      onValueChange={(next) => onChange(next === NO_DISTRICT ? undefined : next)}
    >
      <SelectTrigger id={id} className={className} aria-label={t("area")}>
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value={NO_DISTRICT}>
          {t("anyArea", { city: city.name })}
        </SelectItem>
        {city.districts.map((slug) => (
          <SelectItem key={slug} value={slug}>
            {getDistrict(slug)?.name ?? slug}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
