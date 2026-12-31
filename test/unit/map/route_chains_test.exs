defmodule WandererApp.Map.RouteChainsTest do
  use ExUnit.Case, async: false

  alias WandererApp.Map.RouteChains

  @thera 31_000_005
  @turnur 30_002_086
  @settings %{include_thera: true, include_frig: true, include_eol: true, include_mass_crit: true}

  setup do
    previous =
      for key <- [:thera_data_fetcher, :turnur_data_fetcher], do: {key, WandererApp.Cache.get(key)}

    WandererApp.Cache.put(:thera_data_fetcher, [scout_item(30_003_410, @thera, 1)])

    WandererApp.Cache.put(:turnur_data_fetcher, [
      scout_item(30_001_676, @turnur, 2),
      scout_item(31_000_096, @turnur, 0)
    ])

    on_exit(fn ->
      Enum.each(previous, fn {key, value} -> WandererApp.Cache.put(key, value || []) end)
    end)
  end

  test "includes both Thera and Turnur connections" do
    assert RouteChains.scout_chains(@settings) == [
             %{first: 30_003_410, second: @thera},
             %{first: 30_001_676, second: @turnur},
             %{first: 31_000_096, second: @turnur}
           ]
  end

  test "applies the route settings to Turnur connections" do
    chains = RouteChains.scout_chains(%{@settings | include_frig: false})

    refute %{first: 31_000_096, second: @turnur} in chains
    assert %{first: 30_001_676, second: @turnur} in chains
  end

  test "leaves EVE Scout connections out when the setting is off" do
    assert RouteChains.scout_chains(%{@settings | include_thera: false}) == []
  end

  test "keeps one copy of a connection recorded in both directions" do
    chains = [
      %{first: 1, second: 2},
      %{first: 2, second: 1},
      %{first: 1, second: 2},
      %{first: 3, second: 1}
    ]

    assert RouteChains.unique(chains) == [%{first: 1, second: 2}, %{first: 3, second: 1}]
  end

  defp scout_item(from, to, ship_size) do
    %{
      source_solar_system_id: from,
      destination_solar_system_id: to,
      mass_status: 0,
      time_status: 0,
      ship_size_type: ship_size
    }
  end
end
