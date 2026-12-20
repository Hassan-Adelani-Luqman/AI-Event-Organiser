"use client";

import { useTranslations } from "next-intl";
import { useMutationState } from "@/hooks/use-mutation-state";
import { useState } from "react";
import { MapPin, Heart, ArrowRight, ArrowLeft } from "lucide-react";
import { api } from "@/convex/_generated/api";
import { toast } from "sonner";
import { getErrorMessage } from "@/lib/utils";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { CitySelect } from "@/components/city-select";
import { getCity, getProvince } from "@/convex/lib/locations";
import { CATEGORIES } from "@/lib/data";

type OnboardingModalProps = {
  isOpen: boolean;
  onClose: () => void;
  onComplete: () => void;
};

export default function OnboardingModal({
  isOpen,
  onClose,
  onComplete,
}: OnboardingModalProps) {
  const t = useTranslations("Onboarding");
  const [step, setStep] = useState(1);
  const [selectedInterests, setSelectedInterests] = useState<string[]>([]);
  const [citySlug, setCitySlug] = useState("");
  const city = citySlug ? getCity(citySlug) : undefined;

  const { mutate: completeOnboarding, isPending: isLoading } = useMutationState(
    api.users.completeOnboarding
  );

  const toggleInterest = (categoryId: string) => {
    setSelectedInterests((prev) =>
      prev.includes(categoryId)
        ? prev.filter((id) => id !== categoryId)
        : [...prev, categoryId]
    );
  };

  const handleNext = () => {
    if (step === 1 && selectedInterests.length < 3) {
      toast.error(t("needInterests"));
      return;
    }
    if (step === 2 && !city) {
      toast.error(t("needCity"));
      return;
    }
    if (step < 2) {
      setStep(step + 1);
    } else {
      handleComplete();
    }
  };

  const handleComplete = async () => {
    if (!city) return;
    try {
      await completeOnboarding({
        location: { province: city.province, citySlug: city.slug },
        interests: selectedInterests,
      });
      toast.success(t("welcome"));
      onComplete();
    } catch (error) {
      toast.error(getErrorMessage(error, t("saveFailed")));
    }
  };

  const progress = (step / 2) * 100;

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <div className="mb-4">
            <Progress value={progress} className="h-1" />
          </div>
          <DialogTitle className="flex items-center gap-2 text-2xl">
            {step === 1 ? (
              <>
                <Heart className="w-6 h-6 text-purple-500" />
                {t("interestsTitle")}
              </>
            ) : (
              <>
                <MapPin className="w-6 h-6 text-purple-500" />
                {t("locationTitle")}
              </>
            )}
          </DialogTitle>
          <DialogDescription>
            {step === 1
              ? t("interestsBody")
              : t("locationBody")}
          </DialogDescription>
        </DialogHeader>

        <div className="py-4">
          {/* Step 1: Select Interests */}
          {step === 1 && (
            <div className="space-y-6">
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 max-h-[400px] overflow-y-auto p-2">
                {CATEGORIES.map((category) => (
                  <button
                    key={category.id}
                    type="button"
                    onClick={() => toggleInterest(category.id)}
                    aria-pressed={selectedInterests.includes(category.id)}
                    className={`p-4 rounded-lg border-2 transition-all hover:scale-105 ${
                      selectedInterests.includes(category.id)
                        ? "border-purple-500 bg-purple-500/10 shadow-lg shadow-purple-500/20"
                        : "border-border hover:border-purple-300"
                    }`}
                  >
                    <div className="text-2xl mb-2">{category.icon}</div>
                    <div className="text-sm font-medium">{category.label}</div>
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-2">
                <Badge
                  variant={
                    selectedInterests.length >= 3 ? "default" : "secondary"
                  }
                >
                  {t("selected", { count: selectedInterests.length })}
                </Badge>
                {selectedInterests.length >= 3 && (
                  <span className="text-sm text-green-500">
                    {t("ready")}
                  </span>
                )}
              </div>
            </div>
          )}

          {/* Step 2: Location */}
          {step === 2 && (
            <div className="space-y-6">
              <div className="space-y-2">
                <Label htmlFor="city">{t("city")}</Label>
                <CitySelect
                  id="city"
                  value={citySlug}
                  onChange={setCitySlug}
                  className="h-11 w-full"
                />
              </div>

              {city && (
                <div className="p-4 bg-purple-500/10 border border-purple-500/20 rounded-lg">
                  <div className="flex items-start gap-3">
                    <MapPin className="w-5 h-5 text-purple-500 mt-0.5" />
                    <div>
                      <p className="font-medium">{t("yourLocation")}</p>
                      <p className="text-sm text-muted-foreground">
                        {t("location", {
                          city: city.name,
                          province: getProvince(city.province)?.name ?? "",
                        })}
                      </p>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Actions */}
        <div className="flex gap-3 pt-4">
          {step > 1 && (
            <Button
              variant="outline"
              onClick={() => setStep(step - 1)}
              className="gap-2"
            >
              <ArrowLeft className="w-4 h-4" />
              {t("back")}
            </Button>
          )}
          <Button
            onClick={handleNext}
            disabled={isLoading}
            className="flex-1 gap-2"
          >
            {isLoading
              ? t("finishing")
              : step === 2
                ? t("finish")
                : t("continue")}
            <ArrowRight className="w-4 h-4" />
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
