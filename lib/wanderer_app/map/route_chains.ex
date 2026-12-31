defmodule WandererApp.Map.RouteChains do
  @moduledoc """
  Combines a map's own connections with EVE Scout's Thera and Turnur connections for routing.
  """

  alias WandererApp.Server.{TheraDataFetcher, TurnurDataFetcher}

  @doc """
  EVE Scout connections allowed by the route settings, Thera's and Turnur's together.
  """
  def scout_chains(%{include_thera: true} = routes_settings) do
    {:ok, thera_chains} = TheraDataFetcher.get_chain_pairs(routes_settings)
    {:ok, turnur_chains} = TurnurDataFetcher.get_chain_pairs(routes_settings)

    thera_chains ++ turnur_chains
  end

  def scout_chains(_routes_settings), do: []

  @doc """
  Keeps one copy of each connection, whichever way round it was recorded.
  """
  def unique(chains) do
    Enum.uniq_by(chains, fn %{first: first, second: second} ->
      {min(first, second), max(first, second)}
    end)
  end
end
